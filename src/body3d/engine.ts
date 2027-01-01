import meshUrl from '../assets/body/mesh.bin?url';
import maleUrl from '../assets/body/male.bin?url';
import femaleUrl from '../assets/body/female.bin?url';
import normalUrl from '../assets/body/normal.webp?url';
import maskUrl from '../assets/body/mask.webp?url';
import groupsUrl from '../assets/body/groups.png?url';
import RIG from '../assets/body/rig.json';
import { cross, mix3, norm, sub, dot, type V3 } from './math';
import { BONES, FLEX, FLOOR, POSES, TURN, flat, solve, type PoseId } from './poses';
import { BLUR_FS, BODY_FS, BODY_VS, FLOOR_FS, FLOOR_VS, GLOW_FS, QUAD_VS, SHADE, SHADOW_FS, SHADOW_VS } from './shaders';
import { GearDraw } from '../motion/draw';
import type { Show } from '../motion/show';

export const GROUPS: string[] = RIG.groups; // 0 = reszta ciała, dalej partie z data/exercises.ts
export type Rgb = [number, number, number]; // liniowo, 0–1
export interface BodyLook {
  grow: Record<string, number>;                     // 0 = szczupły, 1 = maksymalny
  color: Record<string, Rgb>; glow?: Record<string, number>;
  show: Record<string, number>;                     // 1 = mięsień odsłonięty (włókna w kolorze color), 0 = skóra
  pose?: Rgb;                                       // gdy podane, w pozach odsłania się główny mięsień w tym kolorze
  bare?: boolean;                                   // bez spodenek, żeby było widać nogi
  neon?: boolean; level?: Record<string, number>;   // neon = świecące płyty zamiast włókien, level = do jakiej wysokości się wypełniają (0–1)
  accent: Rgb; skin: Rgb;
}
interface Data { mesh: ArrayBuffer; shape: ArrayBuffer; img: ImageBitmap[] }

const buf = (u: string) => fetch(u).then(r => r.arrayBuffer());
const bmp = (u: string) => fetch(u).then(r => r.blob()).then(b => createImageBitmap(b, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }));
let common: Promise<[ArrayBuffer, ImageBitmap[]]> | undefined;
const shapes: Record<string, Promise<ArrayBuffer>> = {};
/** Pliki postaci (ok. 1,2 MB) są w aplikacji, więc działają bez internetu. Wczytują się raz, przy pierwszym pokazaniu. */
function load(sex: 'm' | 'k'): Promise<Data> {
  common ??= Promise.all([buf(meshUrl), Promise.all([bmp(normalUrl), bmp(maskUrl), bmp(groupsUrl)])]);
  shapes[sex] ??= buf(sex === 'k' ? femaleUrl : maleUrl);
  return Promise.all([common, shapes[sex]]).then(([[mesh, img], shape]) => ({ mesh, img, shape }))
    .catch(e => { common = undefined; delete shapes[sex]; throw e; });
}

type Mat4 = Float32Array;
function mat(eye: V3, to: V3, proj: (z: number) => [number, number, number, number, number]): Mat4 {
  const z = norm(sub(eye, to)), x = norm(cross([0, 1, 0], z)), y = cross(z, x);
  const [sx, sy, a, b, w] = proj(0); // w: −1 perspektywa, 0 rzut równoległy
  const t: V3 = [-dot(x, eye), -dot(y, eye), -dot(z, eye)], o = new Float32Array(16);
  for (let i = 0; i < 4; i++) {
    const c: V3 = i < 3 ? [x[i], y[i], z[i]] : t;
    o[i * 4] = c[0] * sx; o[i * 4 + 1] = c[1] * sy; o[i * 4 + 2] = c[2] * a + (i === 3 ? b : 0); o[i * 4 + 3] = w ? -c[2] : i === 3 ? 1 : 0;
  }
  return o;
}
const ease = (t: number) => t * t * (3 - 2 * t);
/** Ile partia napina się w danej pozie. */
const FLEXED: Record<PoseId, string[]> = {
  stand: [], ready: ['klatka', 'barki', 'triceps', 'przedramiona'], biceps: ['biceps', 'barki', 'przedramiona', 'czworoglowe', 'brzuch'], back: ['biceps', 'plecy', 'kaptury', 'barki', 'lydki', 'dwuglowe', 'posladki'],
  lats: ['plecy', 'klatka', 'czworoglowe'], most: ['klatka', 'kaptury', 'barki', 'biceps', 'triceps', 'przedramiona', 'czworoglowe'], side: ['klatka', 'biceps', 'triceps', 'lydki', 'dwuglowe'], abs: ['brzuch', 'czworoglowe', 'plecy']
};

/** Mięsień, który dana poza ma pokazać. */
const REVEAL: Partial<Record<PoseId, string[]>> = { ready: ['barki'], biceps: ['biceps'], back: ['plecy'], lats: ['klatka'], most: ['kaptury', 'barki'], side: ['klatka', 'triceps'], abs: ['brzuch'] };

export class BodyScene {
  private gl: WebGL2RenderingContext;
  private body!: WebGLProgram; private shad!: WebGLProgram; private floor!: WebGLProgram;
  private vao!: WebGLVertexArrayObject; private fvao!: WebGLVertexArrayObject; private count = 0; private cloth: [number, number] = [0, 0];
  private tex: WebGLTexture[] = []; private glow!: WebGLProgram; private blur!: WebGLProgram; private logo!: WebGLTexture; private small: { f: WebGLFramebuffer; t: WebGLTexture; d?: WebGLRenderbuffer }[] = []; private sw = 0; private sh = 0;
  private span = new Float32Array(GROUPS.length * 2); private level = new Float32Array(GROUPS.length).fill(1); private depth!: WebGLTexture; private fbo!: WebGLFramebuffer;
  private joints: [V3[], V3[]] = [[], []]; private bones = new Float32Array(BONES.length * 12);
  private loc = new Map<WebGLProgram, Record<string, WebGLUniformLocation | null>>();
  private gear?: GearDraw; motion?: Show; // ruch ćwiczenia (src/motion): zamiast póz postać robi ćwiczenie ze sprzętem
  private raf = 0; private last = 0; private time = 0; private ready = false; private dead = false;
  private from = flat(POSES.stand); private to = flat(POSES.stand); private cur = flat(POSES.stand); private pt = 1; private pose: PoseId = 'stand';
  private grow = new Float32Array(GROUPS.length); private flexed = new Float32Array(GROUPS.length); private first = true;
  private show = new Float32Array(GROUPS.length); private shorts = 1; private col = new Float32Array(GROUPS.length * 4);
  look: BodyLook; yaw = 0; spin = 0; zoom = 1; camY = .2; view = { zoom: 1, y: .2 }; female: boolean; still = false; ring = true; paused = false; fps = 60; rate = 1; // rate = tempo ruchu

  constructor(private canvas: HTMLCanvasElement, sex: 'm' | 'k', look: BodyLook, private onReady?: () => void) {
    const gl = canvas.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: 'low-power' });
    if (!gl) throw new Error('Brak WebGL2');
    this.gl = gl; this.look = look; this.female = sex === 'k';
    // Telefon może zabrać kontekst grafiki w tle. Wtedy budujemy scenę od nowa po powrocie.
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); this.ready = false; });
    canvas.addEventListener('webglcontextrestored', () => { load(sex).then(d => { if (!this.dead) this.build(d); }); });
  }
  start(sex: 'm' | 'k') { return load(sex).then(d => { if (this.dead) return; this.build(d); this.onReady?.(); this.last = performance.now(); this.raf = requestAnimationFrame(this.tick); }); }
  stop() { this.dead = true; cancelAnimationFrame(this.raf); this.gl.getExtension('WEBGL_lose_context')?.loseContext(); }

  setPose(id: PoseId) {
    if (id === this.pose && this.pt >= 1) return;
    this.from = this.cur.slice(); this.to = flat(POSES[id]); this.pose = id; this.pt = 0;
    // Obrót najkrótszą drogą, licząc też to, jak użytkownik ustawił postać palcem.
    this.from[TURN] += this.yaw; this.yaw = 0; this.spin = 0;
    this.from[TURN] = ((this.from[TURN] - this.to[TURN] + 540) % 360 + 360) % 360 - 180 + this.to[TURN];
  }

  private prog(vs: string, fs: string) {
    const gl = this.gl, p = gl.createProgram()!;
    for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]] as [number, string][]) { const x = gl.createShader(t)!; gl.shaderSource(x, s); gl.compileShader(x); gl.attachShader(p, x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(x) || 'shader'); }
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(gl.getProgramInfoLog(p) || 'link');
    this.loc.set(p, {}); return p;
  }
  private u(p: WebGLProgram, n: string) { const m = this.loc.get(p)!; return n in m ? m[n] : (m[n] = this.gl.getUniformLocation(p, n)); }

  private build(d: Data) {
    const gl = this.gl;
    this.body = this.prog(BODY_VS, BODY_FS); this.shad = this.prog(SHADOW_VS, SHADOW_FS); this.floor = this.prog(FLOOR_VS, FLOOR_FS);
    this.glow = this.prog(BODY_VS, GLOW_FS); this.blur = this.prog(QUAD_VS, BLUR_FS); this.small = []; this.sw = 0; this.logo = this.mark();
    const [n, ni] = new Uint32Array(d.mesh, 0, 2); this.count = ni;
    this.vao = gl.createVertexArray()!; gl.bindVertexArray(this.vao);
    const attr = (src: ArrayBuffer, off: number, i: number, size: number, type: number, bytes: number, how: 'norm' | 'raw' | 'int') => {
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      // Trzy liczby na wierzchołek dają krok niepodzielny przez 4, co część układów robi wolno, więc dopełniamy.
      const stride = Math.ceil(bytes / 4) * 4, raw = new Uint8Array(src, off, n * bytes);
      let data = raw;
      if (stride !== bytes) { data = new Uint8Array(n * stride); for (let k = 0; k < n; k++) data.set(raw.subarray(k * bytes, (k + 1) * bytes), k * stride); }
      gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); gl.enableVertexAttribArray(i);
      if (how === 'int') gl.vertexAttribIPointer(i, size, type, stride, 0); else gl.vertexAttribPointer(i, size, type, how === 'norm', stride, 0);
      return off + n * bytes;
    };
    let o = attr(d.shape, 0, 0, 3, gl.SHORT, 6, 'raw'); o = attr(d.shape, o, 1, 3, gl.SHORT, 6, 'raw');
    o = attr(d.shape, o, 2, 3, gl.BYTE, 3, 'norm'); o = attr(d.shape, o, 3, 3, gl.BYTE, 3, 'norm');
    const f = new Float32Array(d.shape.slice(o)), nb = BONES.length + 2;
    this.joints = [0, 1].map(s => Array.from({ length: nb }, (_, i) => [f[(s * nb + i) * 3], f[(s * nb + i) * 3 + 1], f[(s * nb + i) * 3 + 2]] as V3)) as [V3[], V3[]];
    o = attr(d.mesh, 8, 4, 2, gl.UNSIGNED_SHORT, 4, 'norm');
    o = attr(d.mesh, o, 5, 4, gl.UNSIGNED_BYTE, 4, 'int'); o = attr(d.mesh, o, 6, 4, gl.UNSIGNED_BYTE, 4, 'norm');
    o = attr(d.mesh, o, 7, 4, gl.UNSIGNED_BYTE, 4, 'int'); o = attr(d.mesh, o, 8, 4, gl.UNSIGNED_BYTE, 4, 'norm'); 
    // Spodenki to osobny kawałek listy trójkątów: tylko one są widoczne także od środka.
    const ex = new Uint8Array(d.mesh, o, n * 4); o = attr(d.mesh, o, 9, 4, gl.UNSIGNED_BYTE, 4, 'norm');
    const ix = new Uint16Array(d.mesh, o, ni), is3 = (i: number) => ex[ix[i] * 4 + 1] === 120;
    let c0 = 0; while (c0 < ni && !is3(c0)) c0 += 3; let c1 = c0; while (c1 < ni && is3(c1)) c1 += 3; this.cloth = [c0, c1];
    // Od jakiej do jakiej wysokości sięga każda partia: po tym płyty wypełniają się od dołu.
    const big = new Int16Array(d.shape, n * 6, n * 3), gi = new Uint8Array(d.mesh, 8 + n * 12, n * 4), gw = new Uint8Array(d.mesh, 8 + n * 16, n * 4), ys: number[][] = GROUPS.map(() => []);
    for (let k = 0; k < n; k++) if (gw[k * 4] > 150 && ex[k * 4 + 1] === 0) ys[gi[k * 4]].push(big[k * 3 + 1] / RIG.scale);
    ys.forEach((a, i) => { a.sort((x, y) => x - y); this.span.set(a.length ? [a[Math.floor(a.length * .01)] - .25, a[Math.floor(a.length * .99)] + .25] : [0, 1], i * 2); });
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint8Array(d.mesh, o, ni * 2), gl.STATIC_DRAW);
    this.fvao = gl.createVertexArray()!; gl.bindVertexArray(this.fvao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindVertexArray(null);
    const aniso = gl.getExtension('EXT_texture_filter_anisotropic');
    this.tex = d.img.map((im, i) => {
      const t = gl.createTexture()!; gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im);
      if (i === 2) { gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST); }
      else { gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 4); }
      return t;
    });
    this.depth = gl.createTexture()!; gl.bindTexture(gl.TEXTURE_2D, this.depth); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, 1024, 1024);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    this.fbo = gl.createFramebuffer()!; gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, this.depth, 0); gl.drawBuffers([gl.NONE]);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); this.gear = undefined; this.ready = true;
  }

  /** Znak GF na czoło, rysowany z kształtu logo. */
  private mark() {
    const gl = this.gl, c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d')!; x.scale(.32, .32); x.fillStyle = '#fff';
    for (const d of ['M10 212 90 138H218L198 165H102L52 212 105 262H172V224H98L120 198H206V366Z', 'M230 165 250 140H385L352 182H218Z', 'M214 196H337L312 224H244V238H290L268 264H244V325L214 356Z', 'M140 134C160 70 245 70 234 6 290 50 246 92 262 122 272 104 270 92 268 82 300 120 250 140 206 190 206 150 232 130 238 92 214 124 170 120 140 134Z']) x.fill(new Path2D(d));
    const t = gl.createTexture()!; gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return t;
  }
  /** Dwa małe obrazki na poświatę. */
  private sized(w: number, h: number) {
    const gl = this.gl; if (this.sw === w && this.sh === h) return; this.sw = w; this.sh = h;
    this.small.forEach(s => { gl.deleteFramebuffer(s.f); gl.deleteTexture(s.t); if (s.d) gl.deleteRenderbuffer(s.d); });
    this.small = [0, 1].map(i => {
      const f = gl.createFramebuffer()!, t = gl.createTexture()!; gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, w, h);
      for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
      gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
      if (i) return { f, t }; const d = gl.createRenderbuffer()!; gl.bindRenderbuffer(gl.RENDERBUFFER, d); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, d); return { f, t, d };
    });
  }

  private tick = (now: number) => {
    if (this.dead) return;
    this.raf = requestAnimationFrame(this.tick);
    if (document.hidden || this.paused) { this.last = now; return; }
    const dt = Math.min(.05, (now - this.last) / 1000);
    if (now - this.last < 1000 / this.fps - 2) return; // miniaturki rysują 30 klatek, żeby oszczędzać baterię
    this.last = now; this.step(dt); this.draw();
  };
  /** Przesuwa animację o dt sekund. */
  step(dt: number) {
    if (!this.still) this.time += dt * this.rate;
    this.pt = Math.min(1, this.pt + dt / .9); this.yaw += this.spin * dt; this.spin *= Math.exp(-dt * 2.4);
    const k = ease(this.pt); this.cur = this.from.map((x, i) => x + (this.to[i] - x) * k);
    const on = FLEXED[this.pose], j = this.first ? 1 : 1 - Math.exp(-dt * 4);
    GROUPS.forEach((g, i) => {
      const t = g ? this.look.grow[g] ?? 0 : Object.values(this.look.grow).reduce((a, b) => a + b, 0) / Math.max(1, Object.keys(this.look.grow).length);
      this.grow[i] += (t - this.grow[i]) * j; this.flexed[i] += ((on.includes(g) ? (g === 'biceps' ? 1.9 : 1) : .15) * this.cur[FLEX] - this.flexed[i]) * j;
    });
    const L = this.look, rev = L.pose ? REVEAL[this.pose] || [] : [], q = this.first ? 1 : 1 - Math.exp(-dt * 3.2);
    GROUPS.forEach((g, i) => {
      const posed = rev.includes(g), t = Math.max(L.show[g] ?? 0, posed ? .5 + .5 * this.cur[FLEX] : 0);
      // Kolor zmienia się od razu tylko wtedy, gdy mięsień jest zakryty. Inaczej przechodzi płynnie.
      const c = L.show[g] || !L.pose ? L.color[g] || L.skin : L.pose, k = this.show[i] < .03 ? 1 : q;
      for (let a = 0; a < 3; a++) this.col[i * 4 + a] += (c[a] - this.col[i * 4 + a]) * k;
      this.col[i * 4 + 3] += ((L.glow?.[g] || 0) - this.col[i * 4 + 3]) * k; this.level[i] += ((L.level?.[g] ?? 1) - this.level[i]) * q;
      // Neon wypełnia się równym tempem, jak płyn. Włókna pojawiają się miękko.
      this.show[i] = this.first || !L.neon ? this.show[i] + (t - this.show[i]) * q : this.show[i] + Math.max(-dt / .7, Math.min(dt / .9, t - this.show[i]));
    });
    const s = L.bare ? 0 : 1; this.shorts = this.first ? s : this.shorts + Math.max(-dt / .8, Math.min(dt / .8, s - this.shorts));
    this.zoom += (this.view.zoom - this.zoom) * j; this.camY += (this.view.y - this.camY) * j;
    this.first = false;
  }

  /** Rysuje jedną klatkę w bieżącym stanie. */
  draw() {
    const gl = this.gl, c = this.canvas; if (!this.ready || gl.isContextLost()) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1), w = Math.round(c.clientWidth * dpr), h = Math.round(c.clientHeight * dpr); if (!w || !h) return;
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
    const t = this.time, g0 = this.grow[0], breath = Math.sin(t * 1.7), a = this.cur.slice(), fl = this.cur[FLEX];
    // Oddech, lekkie kołysanie i drżenie napiętych mięśni.
    a[6] -= breath * 1.1; a[3] += Math.sin(t * .85) * .7; a[10] += Math.sin(t * .6) * 3 * (1 - fl); a[9] += Math.sin(t * .43) * 1.6;
    for (const o of [12, 33]) { a[o + 10] += breath * 1.3; a[o + 1] += breath * .012 + Math.sin(t * 31 + o) * .0022 * fl; a[o + 5] += Math.sin(t * .8 + o) * .05 * (1 - fl); }
    // Przenoszenie ciężaru z nogi na nogę.
    const sway = Math.sin(t * .72) * .035 * (1 - .6 * fl); a[26] += sway; a[29] += sway; a[47] -= sway; a[50] -= sway; a[2] += sway * 45; a[5] -= sway * 70;
    const J = this.joints[0].map((p, i) => mix3(p, this.joints[1][i], g0)); 
    const mo = this.motion, sh = mo?.step(t, J, this.bones, this.female, this.yaw); if (!sh) solve(a, J, this.bones);
    const yaw = ((sh ? sh.yaw : a[TURN]) + this.yaw) * Math.PI / 180;
    // Zamiast obracać postać, obracamy kamerę i światła wokół niej.
    const R = (v: V3): V3 => [v[0] * Math.cos(-yaw) + v[2] * Math.sin(-yaw), v[1], -v[0] * Math.sin(-yaw) + v[2] * Math.cos(-yaw)];
    const fov = 24 * Math.PI / 180, asp = w / h, half = sh ? Math.max(sh.half[1], sh.half[0] / asp) : Math.max(10.1, 6.6 / asp) / this.zoom, dist = half / Math.tan(fov / 2), cy = sh ? 0 : this.camY;
    const eye = R([0, cy + (sh ? dist * sh.pitch : 1.6), dist]), at: V3 = [0, cy, 0], fy = 1 / Math.tan(fov / 2), N = Math.max(1, dist - (sh ? 24 : 14)), F = dist + (sh ? 24 : 14), lr = sh ? 1 / 14 : 1 / 11;
    const view = mat(eye, at, () => [fy / asp, fy, -(F + N) / (F - N), -2 * F * N / (F - N), -1]);
    const key = R([9, 17, 15]), light = mat(key, [0, 0, 0], () => [lr, lr, -2 / 40, -46 / 40, 0]);
    const G = new Float32Array(GROUPS.length * 4);
    GROUPS.forEach((_, i) => { G[i * 4] = this.grow[i]; G[i * 4 + 1] = this.flexed[i]; });
    const pass = (p: WebGLProgram, m: Mat4) => { gl.useProgram(p); gl.uniformMatrix4fv(this.u(p, 'uView'), false, m); gl.uniform4fv(this.u(p, 'uBone'), this.bones); gl.uniform4fv(this.u(p, 'uGrow'), G); gl.uniform1f(this.u(p, 'uScale'), 1 / RIG.scale); gl.uniform1f(this.u(p, 'uShorts'), ease(this.shorts)); };
    const tris = () => {
      const [a, z] = this.cloth, T = gl.TRIANGLES, U = gl.UNSIGNED_SHORT;
      if (this.shorts > 0) { gl.disable(gl.CULL_FACE); gl.drawElements(T, z - a, U, a * 2); }
      gl.enable(gl.CULL_FACE); gl.drawElements(T, a, U, 0); gl.drawElements(T, this.count - z, U, z * 2);
    };
    gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.bindVertexArray(this.vao);
    gl.bindTexture(gl.TEXTURE_2D, null); gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo); gl.viewport(0, 0, 1024, 1024); gl.clear(gl.DEPTH_BUFFER_BIT); pass(this.shad, light); tris(); if (sh) { this.gear ??= new GearDraw(gl, (v, f) => this.prog(v, f), (p, n) => this.u(p, n), SHADE); this.gear.draw(sh.solids, sh.off, light); gl.bindVertexArray(this.vao); }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    [...this.tex, this.depth].forEach((x, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, x); });
    gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, this.logo);
    const L = this.look, b = this.body, fl2 = (p: WebGLProgram) => {
      pass(p, view); ['uNormal', 'uMask', 'uGroups'].forEach((n, i) => gl.uniform1i(this.u(p, n), i)); gl.uniform1i(this.u(p, 'uLogo'), 4);
      gl.uniform3fv(this.u(p, 'uAccent'), L.accent); gl.uniform4fv(this.u(p, 'uCol'), this.col); gl.uniform1fv(this.u(p, 'uShow'), this.show); gl.uniform1fv(this.u(p, 'uLevel'), this.level); gl.uniform2fv(this.u(p, 'uSpan'), this.span);
      gl.uniform1f(this.u(p, 'uTop'), this.female ? 1 : 0); gl.uniform1f(this.u(p, 'uTime'), t); gl.uniform1f(this.u(p, 'uNeon'), L.neon ? 1 : 0);
      // Mruga co kilka sekund, czasem dwa razy pod rząd. W napiętej pozie mruży oczy.
      const m = t % 4.7, blink = (x: number) => Math.min(1, Math.abs(x) / .09); gl.uniform1f(this.u(p, 'uBlink'), Math.min(blink(m - 3), Math.floor(t / 4.7) % 3 ? 1 : blink(m - 3.3)) * (1 - .18 * fl));
    };
    fl2(b); gl.uniform1i(this.u(b, 'uShadow'), 3);
    gl.uniformMatrix4fv(this.u(b, 'uLight'), false, light); gl.uniform3fv(this.u(b, 'uEye'), eye); gl.uniform3fv(this.u(b, 'uKey'), key); gl.uniform3fv(this.u(b, 'uSkin'), L.skin);
    gl.uniform3fv(this.u(b, 'uF'), R([-.75, .25, .62])); gl.uniform3fv(this.u(b, 'uR1'), R([.9, .35, -.75])); gl.uniform3fv(this.u(b, 'uR2'), R([-.9, .25, -.7]));
    tris();
    if (sh) this.gear!.draw(sh.solids, sh.off, view, { light, eye, key, accent: L.accent, fill: R([-.75, .25, .62]), shadowUnit: 3 });
    if (this.ring) {
      const q = this.floor; gl.useProgram(q); gl.disable(gl.CULL_FACE); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.bindVertexArray(this.fvao);
      gl.uniformMatrix4fv(this.u(q, 'uView'), false, view); gl.uniformMatrix4fv(this.u(q, 'uLight'), false, light); gl.uniform1i(this.u(q, 'uShadow'), 3); gl.uniform3fv(this.u(q, 'uAccent'), L.accent); gl.uniform1f(this.u(q, 'uY'), sh ? sh.off[1] : FLOOR); gl.uniform1f(this.u(q, 'uR'), 5.6);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    // Poświata w jednej czwartej rozdzielczości: rysunek, rozmycie w poziomie i w pionie, dodanie do obrazu.
    const gw = Math.max(1, Math.round(w / 4)), gh = Math.max(1, Math.round(h / 4)); this.sized(gw, gh); const [A, B] = this.small;
    gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, this.tex[2]);
    gl.bindFramebuffer(gl.FRAMEBUFFER, A.f); gl.viewport(0, 0, gw, gh); gl.disable(gl.BLEND); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST);
    if (sh) { gl.colorMask(false, false, false, false); this.gear!.draw(sh.solids, sh.off, view); gl.colorMask(true, true, true, true); } // sprzęt zasłania poświatę
    gl.bindVertexArray(this.vao); fl2(this.glow); tris();
    gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.bindVertexArray(this.fvao); gl.activeTexture(gl.TEXTURE5); gl.useProgram(this.blur); gl.uniform1i(this.u(this.blur, 'uTex'), 5);
    const blit = (to: WebGLFramebuffer | null, from: WebGLTexture, x: number, y: number, k: number) => { gl.bindFramebuffer(gl.FRAMEBUFFER, to); gl.bindTexture(gl.TEXTURE_2D, from); gl.uniform2f(this.u(this.blur, 'uStep'), x / gw, y / gh); gl.uniform1f(this.u(this.blur, 'uGain'), k); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); };
    const r = Math.max(.6, gh / 330) * Math.sqrt(this.zoom); blit(B.f, A.t, r, 0, 1); blit(A.f, B.t, 0, r, 1); blit(B.f, A.t, r * 2.1, 0, 1);
    gl.viewport(0, 0, w, h); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); blit(null, B.t, 0, r * 2.1, .6); gl.bindTexture(gl.TEXTURE_2D, null); gl.disable(gl.BLEND);
    gl.bindVertexArray(null);
  }
}
