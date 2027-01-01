import type { Solid, Tint } from './gear';

// Rysowanie sprzętu: cztery bryły wzorcowe (walec, pudełko, kula, pierścień) ustawiane macierzą.
type Mesh = { vao: WebGLVertexArrayObject; n: number };
const VS = (shadow: boolean) => `#version 300 es
precision highp float; layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; uniform mat4 uView, uLight; uniform vec3 uO, uX, uY, uZ;
out vec3 vP, vN; out vec4 vL;
void main() { vec3 p = uO + uX * aP.x + uY * aP.y + uZ * aP.z; vN = uX * aN.x / dot(uX, uX) + uY * aN.y / dot(uY, uY) + uZ * aN.z / dot(uZ, uZ); vP = p; vL = uLight * vec4(p + normalize(vN) * .05, 1.); gl_Position = uView * vec4(p${shadow ? ' - normalize(vN) * .03' : ''}, 1.); }`;
const FS = (shade: string) => `#version 300 es
precision highp float; in vec3 vP, vN; in vec4 vL; uniform vec3 uEye, uKey, uCol, uAccent, uF; uniform float uMetal, uAlpha; out vec4 o;
${shade}
void main() {
  vec3 n = normalize(vN), v = normalize(uEye - vP), k = normalize(uKey - vP), h = normalize(v + k); if (dot(n, v) < 0.) n = -n;
  float sh = shadow(vL), kd = clamp((dot(n, k) + .25) / 1.25, 0., 1.) * mix(.25, 1., sh), fd = dot(n, normalize(uF)) * .5 + .5, fr = pow(1. - max(0., dot(n, v)), 3.);
  vec3 c = uCol * (vec3(2.3, 2.25, 2.2) * kd + vec3(.62, .65, .72) * fd + .22 + .15 * n.y) + mix(.05, .5, uMetal) * pow(max(0., dot(n, h)), mix(18., 42., uMetal)) * sh + (uAccent * .25 + .06) * fr;
  c = c * (2.51 * c + .03) / (c * (2.43 * c + .59) + .14); o = vec4(pow(clamp(c, 0., 1.), vec3(1. / 2.2)), 1.) * uAlpha;
}`;
const COL: Record<Tint, [number, number, number, number]> = { steel: [.34, .35, .37, 1], plate: [.085, .09, .105, .6], pad: [.03, .032, .04, 0], frame: [.07, .073, .085, .4], rubber: [.16, .165, .18, 0], wood: [.17, .11, .06, 0], wall: [.03, .032, .038, 0], hot: [.9, .3, .05, 0] };

function meshes(): Record<Solid['k'], [number[], number[]]> {
  const quad = (v: number[], ix: number[], rows: number, cols: number, f: (i: number, j: number) => number[]) => { const o = v.length / 6; for (let i = 0; i <= rows; i++) for (let j = 0; j <= cols; j++) v.push(...f(i / rows, j / cols)); for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) { const a = o + i * (cols + 1) + j, b = a + cols + 1; ix.push(a, b, a + 1, a + 1, b, b + 1); } };
  const P = Math.PI * 2, c: [number[], number[]] = [[], []], s: [number[], number[]] = [[], []], t: [number[], number[]] = [[], []], b: [number[], number[]] = [[], []];
  quad(...c, 1, 28, (i, j) => [Math.cos(j * P), i * 2 - 1, Math.sin(j * P), Math.cos(j * P), 0, Math.sin(j * P)]);
  for (const y of [-1, 1]) quad(...c, 1, 28, (i, j) => [Math.cos(j * P) * i, y, Math.sin(j * P) * i, 0, y, 0]);
  quad(...s, 14, 24, (i, j) => { const a = i * Math.PI, r = Math.sin(a), q = [r * Math.cos(j * P), Math.cos(a), r * Math.sin(j * P)]; return [...q, ...q]; });
  quad(...t, 24, 8, (i, j) => { const a = i * P, q = j * P, r = 1 + .17 * Math.cos(q); return [r * Math.cos(a), .17 * Math.sin(q), r * Math.sin(a), Math.cos(q) * Math.cos(a), Math.sin(q), Math.cos(q) * Math.sin(a)]; });
  for (let d = 0; d < 3; d++) for (const q of [-1, 1]) quad(...b, 1, 1, (i, j) => { const p = [0, 0, 0], n = [0, 0, 0]; p[d] = q; n[d] = q; p[(d + 1) % 3] = i * 2 - 1; p[(d + 2) % 3] = j * 2 - 1; return [...p, ...n]; });
  return { cyl: c, sph: s, tor: t, box: b };
}
export class GearDraw {
  private mesh = {} as Record<Solid['k'], Mesh>; private main: WebGLProgram; private shad: WebGLProgram;
  constructor(private gl: WebGL2RenderingContext, prog: (vs: string, fs: string) => WebGLProgram, private u: (p: WebGLProgram, n: string) => WebGLUniformLocation | null, shade: string) {
    this.main = prog(VS(false), FS(shade)); this.shad = prog(VS(true), '#version 300 es\nprecision highp float; void main() {}');
    const m = meshes();
    for (const k in m) {
      const [v, ix] = m[k as Solid['k']], vao = gl.createVertexArray()!; gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW);
      for (const i of [0, 1]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 24, i * 12); }
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(ix), gl.STATIC_DRAW);
      this.mesh[k as Solid['k']] = { vao, n: ix.length };
    }
    gl.bindVertexArray(null);
  }
  /** Rysuje bryły przesunięte o off. Bez lit rysuje sam cień. */
  draw(list: Solid[], off: [number, number, number], view: Float32Array, lit?: { light: Float32Array; eye: number[]; key: number[]; accent: number[]; fill: number[]; shadowUnit: number }) {
    const { gl, u } = this, p = lit ? this.main : this.shad; gl.useProgram(p); gl.disable(gl.CULL_FACE);
    gl.uniformMatrix4fv(u(p, 'uView'), false, view);
    if (lit) { gl.uniformMatrix4fv(u(p, 'uLight'), false, lit.light); gl.uniform3fv(u(p, 'uEye'), lit.eye); gl.uniform3fv(u(p, 'uKey'), lit.key); gl.uniform3fv(u(p, 'uAccent'), lit.accent); gl.uniform3fv(u(p, 'uF'), lit.fill); gl.uniform1i(u(p, 'uShadow'), lit.shadowUnit); gl.uniform1f(u(p, 'uAlpha'), 1); }
    for (const s of list) {
      if (!lit && s.c === 'wall') continue;
      const m = this.mesh[s.k]; gl.bindVertexArray(m.vao);
      gl.uniform3f(u(p, 'uO'), s.o[0] + off[0], s.o[1] + off[1], s.o[2] + off[2]); gl.uniform3fv(u(p, 'uX'), s.x); gl.uniform3fv(u(p, 'uY'), s.y); gl.uniform3fv(u(p, 'uZ'), s.z);
      if (lit) { const c = COL[s.c]; if (s.c === 'hot') gl.uniform3fv(u(p, 'uCol'), lit.accent); else gl.uniform3f(u(p, 'uCol'), c[0], c[1], c[2]); gl.uniform1f(u(p, 'uMetal'), c[3]); }
      gl.drawElements(gl.TRIANGLES, m.n, gl.UNSIGNED_SHORT, 0);
    }
  }
}
