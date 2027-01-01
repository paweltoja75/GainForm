import { add, cross, dot, mul, norm, sub, type V3 } from '../body3d/math';
import type { Solid } from './gear';
import type { Motion } from './kit';
import { solveFrame, type Body } from './solve';

const rad = Math.PI / 180, BIG = 1.153;
/** Jedno ćwiczenie na scenie: ustawia kości i sprzęt oraz kadruje cały ruch. */
export class Show {
  yaw: number; pitch: number; half: [number, number] = [10, 10]; off: V3 = [0, 0, 0]; solids: Solid[] = []; body?: Body; freeze?: number; tight = false; top = false; // tight = kadr tylko na jednej klatce (miniaturka), top = bez łydek, żeby drobny ruch rąk był czytelny
  private fit?: string; private t0 = -1;
  constructor(readonly m: Motion) { this.yaw = m.yaw; this.pitch = m.pitch; }
  private frame(J: V3[]) {
    const e = norm([-Math.sin(this.yaw * rad), this.pitch, Math.cos(this.yaw * rad)]), x = norm(cross([0, 1, 0], e)), y = cross(e, x);
    let lo: V3 = [99, 99, 99], hi: V3 = [-99, -99, -99];
    let cut = false;
    const put = (p: V3, r: number) => { if (cut && p[1] < 5.5) return; const q: V3 = [dot(p, x), dot(p, y), dot(p, e)]; lo = lo.map((v, i) => Math.min(v, q[i] - r)) as V3; hi = hi.map((v, i) => Math.max(v, q[i] + r)) as V3; };
    for (let i = 0; i < (this.tight ? 1 : 16); i++) {
      const t = this.tight ? this.freeze ?? this.m.key : i / 16, b = solveFrame(this.m.at(t), J);
      cut = this.top && b.P[0][1] > 8.4 && b.P[0][1] < 11 && b.head[1] > b.P[0][1] + 4 && Math.max(b.ll.ball[1], b.rl.ball[1]) < 1.5; // tylko stojąc na ziemi
      if (this.m.see) { this.m.see(b).forEach(([p, r]) => put(p, r)); continue; }
      b.P.forEach((p, i) => put(p, i < 5 ? 1.15 : .55)); put(add(b.head, mul([b.headR[1], b.headR[4], b.headR[7]], .75)), 1.1); put(b.ll.ball, .9); put(b.rl.ball, .9);
      for (const s of this.m.gear(b, t)) if (!s.bg) for (const a of [-1, 1]) for (const c of [-1, 1]) for (const d of [-1, 1]) put(add(add(s.o, mul(s.x, a * .85)), add(mul(s.y, c), mul(s.z, d * .85))), 0);
    }
    const c = lo.map((v, i) => (v + hi[i]) / 2) as V3; this.off = mul(add(add(mul(x, c[0]), mul(y, c[1])), mul(e, c[2])), -1);
    this.half = [(hi[0] - lo[0]) / 2 * 1.16 / (this.m.zoom || 1), (hi[1] - lo[1]) / 2 * 1.16 / (this.m.zoom || 1)];
  }
  step(time: number, J: V3[], out: Float32Array, female: boolean, turn = 0): this {
    if (this.t0 < 0) this.t0 = time;
    if (female) J = J.map(p => mul(p, BIG)); // ruchy są ustawione pod wzrost mężczyzny, więc niższa postać rośnie i sięga do sprzętu
    const t = this.freeze ?? ((time - this.t0) / this.m.dur) % 1, key = female + '';
    if (this.fit !== key) { this.frame(J); this.fit = key; }
    const b = this.body = solveFrame(this.m.at(t), J, out); if (female) for (let k = 0; k < out.length; k++) if (k % 4 < 3) out[k] *= BIG; const sx = Math.sin((this.yaw + turn) * rad);
    this.solids = this.m.gear(b, t).filter(s => !s.side || s.side * sx > -.6); // słupek stojący przed postacią znika
    for (let k = 0; k < out.length; k += 12) for (let i = 0; i < 3; i++) out[k + i * 4 + 3] += this.off[i];
    return this;
  }
}
export { sub };
