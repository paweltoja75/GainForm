// Wspólna część: kształt (szczupły → wielki osobno dla każdej partii), napięcie i szkielet.
const BODY = `#version 300 es
precision highp float; precision highp int;
layout(location=0) in vec3 aLean; layout(location=1) in vec3 aBig; layout(location=2) in vec3 aN0; layout(location=3) in vec3 aN1;
layout(location=4) in vec2 aUv; layout(location=5) in uvec4 aBi; layout(location=6) in vec4 aBw; layout(location=7) in uvec4 aGi; layout(location=8) in vec4 aGw; layout(location=9) in vec4 aEx;
uniform vec4 uBone[156]; uniform vec4 uGrow[13]; uniform float uScale; uniform mat4 uView;
void body(out vec3 p, out vec3 n, out float g) {
  g = 0.; float fx = 0.;
  for (int i = 0; i < 4; i++) { vec4 q = uGrow[aGi[i]]; g += q.x * aGw[i]; fx += q.y * aGw[i]; }
  vec3 n0 = normalize(mix(aN0, aN1, clamp(g, 0., 1.)));
  vec3 q = mix(aLean, aBig, g) * uScale + n0 * aEx.x * fx * (.05 + .16 * g);
  vec4 h = vec4(q, 1.); vec4 r0 = vec4(0.), r1 = vec4(0.), r2 = vec4(0.);
  for (int i = 0; i < 4; i++) { int b = int(aBi[i]) * 3; float w = aBw[i]; r0 += uBone[b] * w; r1 += uBone[b + 1] * w; r2 += uBone[b + 2] * w; }
  p = vec3(dot(r0, h), dot(r1, h), dot(r2, h)); n = normalize(vec3(dot(r0.xyz, n0), dot(r1.xyz, n0), dot(r2.xyz, n0)));
}
`;
export const SHADOW_VS = BODY + `void main() { vec3 p, n; float g; body(p, n, g); gl_Position = uView * vec4(p - n * .02, 1.); }`;
export const SHADOW_FS = `#version 300 es
precision mediump float; void main() {}`;
export const BODY_VS = BODY + `uniform mat4 uLight; out vec3 vP; out vec3 vN; out vec2 vUv; out vec4 vL; out float vG; out float vEye;
void main() { body(vP, vN, vG); vUv = aUv; vEye = aEx.y; vL = uLight * vec4(vP + vN * .06, 1.); gl_Position = uView * vec4(vP, 1.); }`;

const SHADE = `
uniform highp sampler2DShadow uShadow;
float shadow(vec4 l) {
  vec3 q = l.xyz / l.w * .5 + .5; if (q.z > 1.) return 1.;
  float s = 0.; for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) s += texture(uShadow, vec3(q.xy + vec2(i, j) * 1.3 / 1024., q.z - .0016));
  return s / 9.;
}`;
export const BODY_FS = `#version 300 es
precision highp float; precision highp int;
in vec3 vP; in vec3 vN; in vec2 vUv; in vec4 vL; in float vG; in float vEye;
uniform sampler2D uNormal, uMask, uGroups; uniform vec3 uEye, uKey, uAccent, uSkin, uEyeGlow; uniform vec4 uCol[13]; uniform vec3 uF, uR1, uR2; uniform float uTop, uPick, uTime, uLight0;
out vec4 o;
${SHADE}
float ggx(vec3 n, vec3 v, vec3 l, float r) { vec3 h = normalize(v + l); float a = r * r, d = dot(n, h); d = d * d * (a * a - 1.) + 1.; return a * a / (3.14 * d * d) * .25 / max(.12, dot(l, h) * dot(l, h)); }
void main() {
  vec3 N = normalize(vN), V = normalize(uEye - vP);
  if (vEye > .5) { o = vec4(uEyeGlow * (.7 + .4 * max(0., dot(N, V))), 1.); return; }
  vec3 tn = texture(uNormal, vUv).xyz, mk = texture(uMask, vUv).xyz; int id = int(texture(uGroups, vUv).r * 255. / 16. + .5);
  // Rzeźba mięśni: im większy mięsień, tym głębsze bruzdy.
  vec3 px = dFdx(vP), py = dFdy(vP); vec2 ux = dFdx(vUv), uy = dFdy(vUv); float det = ux.x * uy.y - uy.x * ux.y;
  vec3 Tg = (px * uy.y - py * ux.y) * sign(det), Bt = (py * ux.x - px * uy.x) * sign(det);
  Tg = normalize(Tg - N * dot(N, Tg)); Bt = normalize(Bt - N * dot(N, Bt));
  float cloth = max(mk.y, mk.z * uTop), def = (.32 + .95 * clamp(vG, 0., 1.)) * (1. - .72 * cloth);
  vec2 sl = (tn.xy - .4982) * 2. * 1.6 * def; vec3 n = normalize(N - Tg * sl.x + Bt * sl.y);
  float cv = smoothstep(.08, .85, tn.z), cav = mix(1., cv, .5 + .5 * def), fib = (mk.x - .5) * 3., m = id == 0 ? 0. : 1.;
  vec4 col = uCol[id];
  // Głowa, dłonie, stopy i ścięgna: ciemna stal. Mięśnie: kolor motywu, w bruzdach prawie czarny.
  vec3 deep = col.rgb * col.rgb * .16 + .006;
  vec3 alb = id == 0 ? uSkin : mix(deep, col.rgb, clamp(.42 + .5 * fib, .03, 1.2)) * mix(.45, 1., smoothstep(.0, 1., cv));
  alb = mix(alb * .16 + .003, alb, mix(cav, 1., cloth * .5));
  float rough = mix(.40, mix(.30, .52, .5 - .5 * fib), m);
  alb = mix(alb, mix(vec3(.012), col.rgb * .16, m * .6), cloth); rough = mix(rough, .7, cloth);
  if (uPick > 0. && int(uPick + .5) != id) alb = mix(alb, vec3(dot(alb, vec3(.3, .5, .2))) * .35, .85);
  float sh = shadow(vL), ao = mix(.45, 1., cav) * (.72 + .28 * n.y);
  vec3 K = normalize(uKey - vP), c = vec3(0.);
  float kd = clamp((dot(n, K) + .12) / 1.12, 0., 1.) * sh;
  vec3 F = normalize(uF); float fd = clamp(dot(n, F) * .5 + .5, 0., 1.);
  c += alb * (vec3(2.5, 2.4, 2.3) * kd + (vec3(.26, .30, .38) + uAccent * .12) * fd * fd * ao + vec3(.10, .10, .12) * ao);
  c += vec3(1., .96, .9) * ggx(n, V, K, rough) * max(0., dot(n, K)) * sh * cav * cav * mix(mix(.55, .75, m), .12, cloth);
  // Kontra z obu stron w kolorze motywu.
  float fr = pow(1. - max(0., dot(n, V)), 3.);
  vec3 R1 = normalize(uR1), R2 = normalize(uR2);
  c += (uAccent * 1.5 + .16) * (max(0., dot(n, R1)) + max(0., dot(n, R2))) * (.22 + fr * 1.5) * mix(.15, 1., cav) * mix(.5, 1., m);
  float pulse = .75 + .25 * sin(uTime * 2.6);
  c += col.rgb * col.a * pulse * (.35 + .65 * cav) * m * (1. - .6 * cloth);
  c *= uLight0; c = c * (2.51 * c + .03) / (c * (2.43 * c + .59) + .14);
  o = vec4(pow(clamp(c, 0., 1.), vec3(1. / 2.2)), 1.);
}`;
// Podest: cień postaci, poświata i pierścień w kolorze motywu.
export const FLOOR_VS = `#version 300 es
precision highp float; layout(location=0) in vec2 aP; uniform mat4 uView, uLight; uniform float uY, uR; out vec2 vP; out vec4 vL;
void main() { vec3 p = vec3(aP.x * uR, uY, aP.y * uR); vP = aP; vL = uLight * vec4(p, 1.); gl_Position = uView * vec4(p, 1.); }`;
export const FLOOR_FS = `#version 300 es
precision highp float; in vec2 vP; in vec4 vL; uniform vec3 uAccent; out vec4 o;
${SHADE}
void main() {
  float r = length(vP), s = shadow(vL), w = fwidth(r) * 1.2;
  float ring = smoothstep(.018 + w, .0, abs(r - .86)) + .4 * smoothstep(.008 + w, 0., abs(r - .95));
  float halo = exp(-pow((r - .86) * 9., 2.)) * .22, disc = smoothstep(1., .2, r) * .62, edge = smoothstep(1., .93, r);
  vec3 c = uAccent * (ring * .95 + halo) * edge + vec3(.05) * smoothstep(1., 0., r) * s; float a = clamp(disc * (1.25 - .6 * s) + ring * .9 + halo, 0., 1.) * edge;
  o = vec4(pow(min(c, 1.), vec3(1. / 2.2)) * min(1., a + .1) * edge, a);
}`;
