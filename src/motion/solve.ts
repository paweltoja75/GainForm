import { add, cross, dot, euler, fromTo, I3, mix3, mm, mul, mv, norm, rot, sub, type M3, type V3 } from '../body3d/math';
import { BONES } from '../body3d/poses';
import RIG from '../assets/body/rig.json';

/**
 * Szkielet w ruchu. Scena ma podłogę na y = 0, jednostka to 10 cm, postać patrzy w +z, a jej lewa strona to +x.
 * Kończynę opisuje się na dwa sposoby: celem (dłoń albo kostka ma być w tym punkcie) albo kierunkiem i zgięciem.
 */
export interface Arm {
  h?: V3; e?: V3;                 // cel chwytu i strona, w którą wychodzi łokieć
  u?: V3; b?: V3; x?: number;     // albo: kierunek ramienia, strona zgięcia i kąt zgięcia łokcia
  g: V3;                          // dokąd wskazuje kciuk (oś trzymanego drążka)
  f?: V3;                         // kierunek palców, gdy dłoń leży płasko; bez tego dłoń jest przedłużeniem przedramienia
  fist?: number; lift?: number; fwd?: number; bend?: number; // zaciśnięcie, uniesienie i wysunięcie barku, zgięcie nadgarstka (+ w stronę dłoni)
  mix?: [Arm, Arm, number];       // przejście między dwoma różnymi opisami
  curl?: V3;                      // zgięcie kolejnych stawów palców w stopniach (zamiast fist)
  c?: number;                     // 1 = współrzędne względem klatki (od środka barków)
}
export interface Leg {
  a?: V3; k?: V3;                 // cel kostki i strona kolana
  u?: V3; b?: V3; x?: number;     // albo: kierunek uda, strona, w którą idzie łydka, i kąt zgięcia
  t?: V3; pt?: number; tb?: number; // kierunek palców stopy albo obciągnięcie stopy (stopnie); zgięcie palców
  mix?: [Leg, Leg, number];
}
export interface Frame { p: V3; rot: V3; sp: V3; ch: V3; hd: V3; l: Arm; r: Arm; ll: Leg; rl: Leg; tw?: number; pin?: V3; pinR?: number } // tw = obrót wokół własnej osi ciała, pin = punkt, w którym mają być dłonie
export interface Hand { at: V3; thumb: V3; palm: V3; dir: V3; wrist: V3; elbow: V3; sh: V3; miss: number }
export interface Foot { ankle: V3; ball: V3; dir: V3; up: V3; knee: V3; hip: V3; miss: number }
export interface Body { P: V3[]; R: M3[]; l: Hand; r: Hand; ll: Foot; rl: Foot; pelvis: V3; chest: V3; chestR: M3; head: V3; headR: M3; mid: V3 }

const PARENT: number[] = RIG.parent, B = (n: string) => BONES.indexOf(n), T = (a: M3): M3 => [a[0], a[3], a[6], a[1], a[4], a[7], a[2], a[5], a[8]];
/** Układ osi: pierwsza wzdłuż a, druga jak najbliżej b (kolumny macierzy). */
export const axes = (a: V3, b: V3): M3 => { const x = norm(a), y = norm(sub(b, mul(x, dot(b, x)))), z = cross(x, y); return [x[0], y[0], z[0], x[1], y[1], z[1], x[2], y[2], z[2]]; };
const THUMB = [35, -20, -1, 0, 45, 55];

/** Kończyn opisanych inaczej (cel i kierunek) nie da się mieszać liczbami, więc solver liczy obie i miesza wynik. */
const differ = (a: object, b: object) => 'mix' in a || 'mix' in b || ('g' in a && 'g' in b ? 'h' in a !== 'h' in b || !(a as Arm).f !== !(b as Arm).f || !(a as Arm).c !== !(b as Arm).c : ('k' in a || 'x' in a) && ('k' in b || 'x' in b) && ('a' in a !== 'a' in b || !(a as Leg).t !== !(b as Leg).t));
/** Miesza dwie klatki: wszystkie liczby płynnie przechodzą z a do b. */
export function blend<X>(a: X, b: X, k: number): X {
  if (typeof a === 'number' && typeof b === 'number') return a + (b - a) * k as X;
  if (Array.isArray(a) && Array.isArray(b)) return a.map((v, i) => blend(v, b[i], k)) as X;
  if (a && b && typeof a === 'object') {
    if (differ(a, b as object)) return (k <= 0 ? a : k >= 1 ? b : { mix: [a, b, k], g: [0, 0, 0] }) as X;
    const o: Record<string, unknown> = { ...b }; for (const q in a) { const v = (b as Record<string, unknown>)[q]; o[q] = v === undefined ? a[q] : blend(a[q] as unknown, v, k); } return o as X; }
  return (a === undefined ? b : a) as X;
}

export function solveFrame(f: Frame, J0: V3[], out?: Float32Array): Body {
  const J = J0.slice(), cl0 = J[B('upperarm_l')];
  // Obojczyk obraca się w stawie przy mostku (w pliku postaci ten punkt jest pusty).
  J[B('clavicle_l')] = [.25, cl0[1] + .15, cl0[2] + .1]; J[B('clavicle_r')] = [-.25, cl0[1] + .15, cl0[2] + .1];
  const R: M3[] = BONES.map(() => I3), P: V3[] = BONES.map(() => [0, 0, 0]);
  const set = (n: number, r: M3) => { const p = PARENT[n]; R[n] = r; P[n] = p < 0 ? f.p : add(P[p], mv(R[p], sub(J[n], J[p]))); };
  set(0, f.tw ? mm(euler(...f.rot), rot([0, 1, 0], f.tw)) : euler(...f.rot));
  const sp = euler(f.sp[0] / 2, f.sp[1] / 2, f.sp[2] / 2), s3 = B('spine_03');
  set(B('spine_01'), mm(R[0], sp)); set(B('spine_02'), mm(R[B('spine_01')], sp)); set(s3, mm(R[B('spine_02')], euler(...f.ch)));
  const hd = euler(f.hd[0] / 2, f.hd[1] / 2, f.hd[2] / 2); set(B('neck_01'), mm(R[s3], hd)); set(B('head'), mm(R[B('neck_01')], hd));
  const mid = add(P[s3], mv(R[s3], sub([0, cl0[1], cl0[2]], J[s3])));

  /** Dowolny opis ręki zamienia na kierunki, żeby dało się go zmieszać z innym. */
  const plainA = (s: 'l' | 'r', a: Arm): Arm => { if (a.mix) return blend(plainA(s, a.mix[0]), plainA(s, a.mix[1]), a.mix[2]); const h = arm(s, a), d1 = norm(sub(h.elbow, h.sh)), d2 = norm(sub(h.wrist, h.elbow)), x = Math.acos(Math.max(-1, Math.min(1, dot(d1, d2)))) * 180 / Math.PI, e = a.c ? mv(R[s3], a.e || a.b!) : a.e || a.b!; return { u: d1, b: x < 4 ? (a.h ? mul(e, -1) : e) : d2, x, g: h.thumb, f: a.f ? h.dir : d2, fist: a.fist ?? 1, lift: a.lift || 0, fwd: a.fwd || 0, bend: 0 }; };
  const plainL = (s: 'l' | 'r', g: Leg): Leg => { if (g.mix) return blend(plainL(s, g.mix[0]), plainL(s, g.mix[1]), g.mix[2]); const q = leg(s, g), d1 = norm(sub(q.knee, q.hip)), d2 = norm(sub(q.ankle, q.knee)), x = Math.acos(Math.max(-1, Math.min(1, dot(d1, d2)))) * 180 / Math.PI; return { u: d1, b: x < 4 ? (g.k ? mul(g.k, -1) : g.b!) : d2, x, t: q.dir, tb: g.tb || 0 }; };
  const arm = (s: 'l' | 'r', a: Arm): Hand => {
    if (a.mix) a = plainA(s, a);
    const m = s === 'r' ? -1 : 1, b = (n: string) => B(n + '_' + s), cl = b('clavicle'), ua = b('upperarm'), fa = b('lowerarm'), ha = b('hand');
    const W = (v: V3): V3 => a.c ? mv(R[s3], v) : v, tgt = a.h && (a.c ? add(mid, W(a.h)) : a.h);
    const r1 = sub(J[fa], J[ua]), r2 = sub(J[ha], J[fa]), L1 = Math.hypot(...r1), L2 = Math.hypot(...r2), n0 = norm(cross(r1, r2));
    const k1 = J[b('middle_01')], F0 = norm(sub(k1, J[ha])), T0 = norm(sub(J[b('index_01')], J[b('pinky_01')])), H0 = axes(F0, T0);
    const fist = a.fist ?? 1, pal0 = mul(cross(F0, norm(sub(T0, mul(F0, dot(T0, F0))))), m); // w stronę wnętrza dłoni
    const reach = Math.hypot(...sub(k1, J[ha])), grip = a.f ? add(mul(F0, reach * .75), mul(pal0, fist < .35 ? -.3 : .3)) : add(mul(F0, reach * .94), mul(pal0, .32));
    const thumb = norm(W(a.g)); let d1: V3 = [0, -1, 0], d2: V3 = [0, -1, 0], n: V3 = [1, 0, 0], Rh: M3 = I3, miss = 0;
    if (tgt) d2 = norm(sub(tgt, mid));
    for (let it = 0; it < 6; it++) {
      // Łopatka pomaga: bark idzie w górę, gdy ramię jest nad głową, i w przód, gdy sięga przed siebie.
      const lc = mv(T(R[s3]), d1), up = Math.max(0, lc[1] + .25) * 24 + (a.lift || 0), fw = Math.max(0, lc[2]) * 9 + (a.fwd || 0) - Math.max(0, -lc[2]) * 8;
      set(cl, mm(R[s3], mm(rot([0, 1, 0], -fw * m), rot([0, 0, 1], up * m)))); P[ua] = add(P[cl], mv(R[cl], sub(J[ua], J[cl])));
      if (tgt) {
        const w = sub(tgt, mv(Rh, it ? grip : [0, 0, 0])), v = sub(w, P[ua]), D = Math.hypot(...v), d = Math.min(D, (L1 + L2) * .9985), ax = norm(v); miss = D - d;
        const pole = W(a.e!), e = norm(sub(pole, mul(ax, dot(pole, ax)))), c = (L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), co = Math.max(-1, Math.min(1, c)), si = Math.sqrt(1 - co * co);
        d1 = add(mul(ax, co), mul(e, si)); d2 = norm(sub(mul(ax, d), mul(d1, L1))); n = cross(e, ax);
      } else {
        d1 = norm(W(a.u!)); const bd = W(a.b!), e = norm(sub(bd, mul(d1, dot(bd, d1)))), q = (a.x || 0) * Math.PI / 180;
        d2 = add(mul(d1, Math.cos(q)), mul(e, Math.sin(q))); n = cross(d1, e);
      }
      const fd0 = a.f ? norm(W(a.f)) : d2, fd1 = norm(sub(fd0, mul(thumb, a.f ? 0 : dot(fd0, thumb)))), pd = mul(cross(fd1, thumb), m);
      const q = (a.bend || 0) * Math.PI / 180, fd = a.f ? fd1 : add(mul(fd1, Math.cos(q)), mul(pd, Math.sin(q)));
      Rh = mm(axes(fd, thumb), T(H0));
    }
    const Ru = mm(axes(d1, n), T(axes(r1, n0))); set(ua, Ru);
    const Rf0 = mm(axes(d2, n), T(axes(r2, n0))), rel = mm(Rh, T(Rf0));
    // Skręt dłoni względem przedramienia rozkłada się na przedramię i nadgarstek.
    const tw = 2 * Math.atan2(dot([rel[7] - rel[5], rel[2] - rel[6], rel[3] - rel[1]], d2), 1 + rel[0] + rel[4] + rel[8]) * 180 / Math.PI;
    set(fa, mm(rot(d2, Math.max(-100, Math.min(100, tw > 180 ? tw - 360 : tw < -180 ? tw + 360 : tw)) * .5), Rf0)); set(ha, Rh);
    const fdir = norm(sub(J[b('middle_02')], J[b('middle_01')])), palm = norm(cross(sub(J[b('pinky_01')], J[b('index_01')]), fdir)), curl = mul(cross(fdir, palm), m);
    for (const q of ['index', 'middle', 'ring', 'pinky']) [1, 2, 3].forEach(k => set(b(`${q}_0${k}`), mm(R[k > 1 ? b(`${q}_0${k - 1}`) : ha], rot(curl, a.curl ? a.curl[k - 1] : fist * [78, 96, 66][k - 1]))));
    [1, 2, 3].forEach(k => set(b(`thumb_0${k}`), mm(R[k > 1 ? b(`thumb_0${k - 1}`) : ha], k === 1 ? mm(rot(fdir, fist * THUMB[0] * m), rot(curl, fist * THUMB[1])) : rot(add(mul(palm, THUMB[2]), mul(curl, THUMB[3])), fist * [0, THUMB[4], THUMB[5]][k - 1]))));
    return { at: add(P[ha], mv(Rh, grip)), thumb, palm: mv(Rh, pal0), dir: mv(Rh, F0), wrist: P[ha], elbow: P[fa], sh: P[ua], miss };
  };
  /** Stopa opisana kierunkiem nie może wejść pod ziemię: wtedy kolano zgina się mocniej, tak jak w prawdziwym ruchu. */
  const leg = (s: 'l' | 'r', g: Leg): Foot => {
    const h = legAt(s, g), low = Math.min(h.ball[1] - .35, h.ankle[1] - .5); if (f.pin || g.a || low > -.02) return h;
    const a = add(h.ankle, [0, -low, 0]), ax = norm(sub(a, h.hip)), kn = sub(h.knee, h.hip), k = sub(kn, mul(ax, dot(kn, ax)));
    return legAt(s, { a, k: add(k, [0, .4, .25]), t: h.dir, tb: g.tb });
  };
  const legAt = (s: 'l' | 'r', g: Leg): Foot => {
    if (g.mix) g = plainL(s, g);
    const b = (n: string) => B(n + '_' + s), th = b('thigh'), ca = b('calf'), ft = b('foot'), ba = b('ball');
    const r1 = sub(J[ca], J[th]), r2 = sub(J[ft], J[ca]), L1 = Math.hypot(...r1), L2 = Math.hypot(...r2); set(th, I3);
    let d1: V3, d2: V3, n: V3, miss = 0;
    if (g.a) {
      const v = sub(g.a, P[th]), D = Math.hypot(...v), d = Math.min(D, (L1 + L2) * .9985), ax = norm(v), e = norm(sub(g.k!, mul(ax, dot(g.k!, ax)))), co = Math.max(-1, Math.min(1, (L1 * L1 + d * d - L2 * L2) / (2 * L1 * d)));
      miss = D - d; d1 = add(mul(ax, co), mul(e, Math.sqrt(1 - co * co))); d2 = norm(sub(mul(ax, d), mul(d1, L1))); n = cross(e, ax);
    } else {
      d1 = norm(g.u!); const e = norm(sub(g.b!, mul(d1, dot(g.b!, d1)))), q = (g.x || 0) * Math.PI / 180; d2 = add(mul(d1, Math.cos(q)), mul(e, Math.sin(q))); n = cross(d1, e);
    }
    set(th, mm(axes(d1, n), T(axes(r1, [1, 0, 0])))); set(ca, mm(axes(d2, n), T(axes(r2, [1, 0, 0]))));
    const q = (g.pt || 0) * Math.PI / 180, fr = cross(d2, n), t = g.t ? norm(g.t) : add(mul(fr, Math.cos(q)), mul(d2, Math.sin(q))), up = Math.abs(dot(t, d2)) > .98 ? fr : mul(d2, -1);
    const Rt = mm(axes(t, up), T(axes([0, 0, 1], [0, 1, 0]))); set(ft, Rt); set(ba, mm(Rt, rot([1, 0, 0], -(g.tb || 0))));
    return { ankle: P[ft], ball: P[ba], dir: t, up: mv(Rt, [0, 1, 0]), knee: P[ca], hip: P[th], miss };
  };
  const l = arm('l', f.l), r = arm('r', f.r), ll = leg('l', f.ll), rl = leg('r', f.rl);
  let pelvis = P[0], m2 = mid;
  if (f.pin) {
    // Cała postać przesuwa się tak, żeby dłonie (albo jedna dłoń) trafiły w zadany punkt.
    const c = f.pinR === 1 ? l.at : f.pinR === -1 ? r.at : mix3(l.at, r.at, .5), d = sub(f.pin, c), mvv = (v: V3) => add(v, d);
    P.forEach((v, i) => { P[i] = mvv(v); }); pelvis = P[0]; m2 = mvv(mid);
    for (const h of [l, r]) { h.at = mvv(h.at); h.wrist = mvv(h.wrist); h.elbow = mvv(h.elbow); h.sh = mvv(h.sh); }
    for (const h of [ll, rl]) { h.ankle = mvv(h.ankle); h.ball = mvv(h.ball); h.knee = mvv(h.knee); h.hip = mvv(h.hip); }
  }
  if (out) BONES.forEach((_, i) => { const q = R[i], t = sub(P[i], mv(q, J[i])), k = i * 12; for (let c = 0; c < 3; c++) { out[k + c * 4] = q[c * 3]; out[k + c * 4 + 1] = q[c * 3 + 1]; out[k + c * 4 + 2] = q[c * 3 + 2]; out[k + c * 4 + 3] = t[c]; } });
  return { P, R, l, r, ll, rl, pelvis, chest: P[s3], chestR: R[s3], head: P[B('head')], headR: R[B('head')], mid: m2 };
}
export { fromTo };
