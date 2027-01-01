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
// Spodenki: v = 0 pas, 1 koniec nogawki. uShorts mówi, dokąd teraz sięgają (1 = założone, 0 = zdjęte).
const WEAR = `
uniform float uShorts;
/** Czy ten fragment zasłaniają spodenki albo jest zdjętą częścią spodenek. */
bool hidden(int mt, float bodyV, float clothV) {
  if (mt == 3) return clothV < 0. || clothV > uShorts || uShorts < .03;
  return mt == 0 && bodyV * 2. - .5 > .04 && bodyV * 2. - .5 < uShorts - .10;
}`;
export const SHADOW_VS = BODY + `out vec3 vEx; void main() { vec3 p, n; float g; body(p, n, g); vEx = vec3(aEx.yz, aUv.y); gl_Position = uView * vec4(p - n * .02, 1.); }`;
export const SHADOW_FS = `#version 300 es
precision highp float; in vec3 vEx; ${WEAR}
void main() { if (hidden(int(vEx.x * 6.375 + .5), vEx.y, vEx.z * 2. - .5)) discard; }`;
export const BODY_VS = BODY + `uniform mat4 uLight; out vec3 vP; out vec3 vN; out vec2 vUv; out vec4 vL; out float vG; out vec3 vEx;
void main() { body(vP, vN, vG); vUv = aUv; vEx = vec3(aEx.yz, aBig.y * uScale); vL = uLight * vec4(vP + vN * .06, 1.); gl_Position = uView * vec4(vP, 1.); }`;

export const SHADE = `
uniform highp sampler2DShadow uShadow;
float shadow(vec4 l) {
  vec3 q = l.xyz / l.w * .5 + .5; if (q.z > 1.) return 1.;
  float s = 0.; for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) s += texture(uShadow, vec3(q.xy + vec2(i, j) * 1.3 / 1024., q.z - .0016));
  return s / 9.;
}`;
// Materiały: 0 ciało, 1 głowa, 2 oko, 3 spodenki, 4 but (scripts/body/parts.py).
export const BODY_FS = `#version 300 es
precision highp float; precision highp int;
in vec3 vP; in vec3 vN; in vec2 vUv; in vec4 vL; in float vG; in vec3 vEx;
uniform sampler2D uNormal, uMask, uGroups; uniform vec3 uEye, uKey, uAccent, uSkin; uniform vec4 uCol[13]; uniform float uShow[13]; uniform vec3 uF, uR1, uR2; uniform float uTop, uTime, uBlink;
out vec4 o;
${SHADE}${WEAR}
float ggx(vec3 n, vec3 v, vec3 l, float r) { vec3 h = normalize(v + l); float a = r * r, d = dot(n, h); d = d * d * (a * a - 1.) + 1.; return a * a / (3.14 * d * d) * .25 / max(.12, dot(l, h) * dot(l, h)); }
void main() {
  vec3 N = normalize(vN), V = normalize(uEye - vP), n = N, alb = uSkin, glow = vec3(0.); int mt = int(vEx.x * 6.375 + .5);
  float rough = .62, spec = .5, ao = 1., rim = .8, cv = vUv.y * 2. - .5;
  vec2 dx = dFdx(vUv), dy = dFdy(vUv); vec3 px = dFdx(vP), py = dFdy(vP);
  vec4 bump = texture(uNormal, vUv, 1.7), fine = texture(uNormal, vUv), mk = texture(uMask, vUv); int id = int(texture(uGroups, vUv).r * 255. / 16. + .5);
  if (hidden(mt, vEx.y, cv)) discard;
  if (mt == 2) {
    vec2 e = vUv * 2. - 1.; e.y /= max(.06, uBlink); float r = dot(e, e); if (r > 1.) discard;
    o = vec4(mix(vec3(1.), pow(uAccent, vec3(.45)), .12 + .5 * smoothstep(.45, 1., r)), 1.); return;
  }
  if (mt == 0) {
    float cloth = mk.y * (vEx.z > 3. ? uTop : 1.), big = clamp(vG, 0., 1.), show = id == 0 ? 0. : uShow[id] * (1. - cloth);
    // Mięsień odsłania się od środka na zewnątrz, a na brzegu zostaje jasna obwódka jak nacięta skóra.
    float fw = fwidth(fine.z), far = 1. - .65 * smoothstep(.06, .30, fw);
    float cut = mix(1.16, .20, show), w = .035 + min(fw, .12), in_ = smoothstep(cut - w, cut + w, fine.z) * step(.001, show), line = in_ * (1. - smoothstep(cut + .06, cut + .20 + w, fine.z));
    float det = dx.x * dy.y - dy.x * dx.y; vec3 Tg = (px * dy.y - py * dx.y) * sign(det), Bt = (py * dx.x - px * dy.x) * sign(det);
    Tg = normalize(Tg - N * dot(N, Tg)); Bt = normalize(Bt - N * dot(N, Bt));
    float def = (.34 + .86 * big) * (1. - .75 * cloth); vec2 sl = mix(bump.xy, fine.xy, in_) - .4982; sl *= 2. * mix(1.5, 1.35, in_) * def; n = normalize(N - Tg * sl.x + Bt * sl.y);
    float cav = smoothstep(.02, .75, bump.z); ao = mix(1., cav, mix(.35, .62, big) * (1. - cloth));
    vec4 col = uCol[id]; float fib = clamp(.5 + (mk.x - .5) * 2.6, 0., 1.); vec3 ivory = vec3(.78, .66, .56);
    vec3 meat = mix(col.rgb * mix(.30, .55, fib), mix(col.rgb, ivory, .22), smoothstep(.55, 1., fib)); meat = mix(meat, col.rgb, .35);
    meat = mix(meat, ivory * mix(.62, 1., fib), smoothstep(.25, .95, mk.z) * .5 * far); meat = mix(meat, ivory, line * .85 * far * smoothstep(.6, 1., show));
    alb = mix(alb, meat, in_); rough = mix(rough, .40, in_); spec = mix(spec, .8, in_);
    glow = col.rgb * col.a * (.75 + .25 * sin(uTime * 2.6)) * in_ * (1. - line);
    float edge = cloth * (1. - smoothstep(.75, .98, cloth)) * smoothstep(.25, .5, cloth); alb = mix(alb, mix(mix(vec3(.011), uCol[id].rgb * .4, vEx.z > 3. && id > 0 ? uShow[id] * .8 : 0.), uAccent * .8, edge), smoothstep(.3, .55, cloth)); spec *= 1. - .7 * cloth;
  } else if (mt == 3) {
    // Materiał: miękkie fałdy, gumka w pasie, lamówka na nogawce i pasek z boku w kolorze motywu.
    float side = abs(vUv.x - .5), trim = smoothstep(uShorts - .085, uShorts - .075, cv), stripe = smoothstep(.034, .028, side) * step(.12, cv), band = smoothstep(.115, .105, cv);
    float fold = sin(vUv.x * 21. + cv * 5.) * .5 + sin(vUv.x * 9. - cv * 11.) * .5; n = normalize(N + normalize(cross(N, vec3(0., 1., 0.))) * fold * .16 * smoothstep(.1, .9, cv));
    alb = mix(vec3(.009, .009, .0105) * (1. + .5 * band), uAccent * .85 + .02, max(trim, stripe)); alb *= 1. - .55 * band * smoothstep(.3, .6, abs(sin(vUv.x * 160.)));
    ao = mix(1., .55, smoothstep(.02, .0, abs(cv - .112))); rough = .75; spec = .25; rim = .45 * smoothstep(0., .08, .5 - side); if (!gl_FrontFacing) { n = -n; ao = .35; rim = 0.; }
  } else if (mt == 4) {
    float h = vUv.y * 1.4, x = vUv.x, sole = smoothstep(.30, .285, h + .05 * smoothstep(.55, 1., x)), top = smoothstep(.2, .6, N.y);
    float lace = top * step(.40, x) * step(x, .68) * smoothstep(.45, .6, abs(sin(x * 58.))), mark = smoothstep(.05, .035, abs(h - .30 - (x - .22) * 1.5)) * step(.24, x) * step(x, .62) * (1. - top);
    alb = mix(vec3(.016), uAccent * .85 + .02, max(max(lace, mark), smoothstep(.02, .012, abs(h - .30)))); alb = mix(alb, vec3(.62), sole); rough = .5; ao = mix(.6, 1., smoothstep(.0, .25, h));
  } else rough = .5;
  float sh = shadow(vL); ao *= .74 + .26 * n.y;
  vec3 K = normalize(uKey - vP), F = normalize(uF), R1 = normalize(uR1), R2 = normalize(uR2);
  float kd = clamp((dot(n, K) + .2) / 1.2, 0., 1.) * mix(.12, 1., sh), fd = clamp(dot(n, F) * .5 + .5, 0., 1.), fr = pow(1. - max(0., dot(N, V)), 3.);
  vec3 c = alb * (vec3(2.7, 2.6, 2.5) * kd + (vec3(.52, .56, .64) + uAccent * .10) * fd * fd * ao + vec3(.20, .20, .23) * ao);
  c += vec3(1., .97, .92) * ggx(n, V, K, rough) * max(0., dot(n, K)) * sh * ao * spec * .8;
  // Kontra z obu stron w kolorze motywu.
  c += (uAccent * 1.1 + .12) * (max(0., dot(n, R1)) + max(0., dot(n, R2))) * (.10 + fr * 1.2) * ao * rim + glow;
  c = c * (2.51 * c + .03) / (c * (2.43 * c + .59) + .14);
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
