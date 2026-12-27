// Kolory ciemnych motywów w jednej tabeli. Użycie: node scripts/theme-art/palety.mjs → src/theme-palettes.css
// Z tła, akcentu i drugiego akcentu powstaje cały zestaw: karty, linie, przyciski, karta treningu i odcień logo, więc wszystko do siebie pasuje.
// Jasne motywy (perla, pergamin, zen, niebo) mają kolory dobrane ręcznie w src/themes.css.
import { writeFileSync } from 'node:fs';

// id: [tło, akcent, drugi akcent, czcionka nagłówków, zaokrąglenie, opcje]
const T = {
  krew: ['#0c0304', '#d3182a', '#ff5a63', 'Wet', 14],
  woda: ['#03182e', '#1fa8ee', '#86dcff', 'Righteous', 18],
  deszcz: ['#09121c', '#f0963a', '#ffc27d', 'Bebas', 16, { cool: '#5c86a8' }],
  ponury: ['#101315', '#c9b27c', '#e9d8ab', 'Grenze', 8, { cool: '#7b858c' }],
  ocean: ['#02141d', '#1fb9c4', '#84e9ec', 'Audiowide', 18],
  graffiti: ['#100e14', '#ff2e88', '#ffe119', 'Sedgwick', 8, { cool: '#8a3cff' }],
  neon: ['#07041a', '#ff2ea6', '#3fe9ff', 'Oxanium', 3, { cool: '#6a0f86' }],
  kosmos: ['#06040f', '#a05cff', '#d9b0ff', 'Audiowide', 18, { logo: 'hue-rotate(262deg) saturate(1.2) brightness(1.2)' }],
  mrok: ['#050507', '#8f86ba', '#c9c2e8', 'Pirata', 4],
  retro: ['#0d0420', '#ff3f9e', '#ffb65c', 'Righteous', 10, { cool: '#6a1fa0' }],
  dzungla: ['#04120a', '#3fae52', '#a5e58a', 'Guerrilla', 16],
  wulkan: ['#0b0605', '#ff5a12', '#ffa53f', 'Unbounded', 12],
  zelazo: ['#0d0f12', '#ff7a1f', '#c9d3dc', 'SairaStencil', 5, { cool: '#6d7883' }],
  sakura: ['#140a15', '#f0709c', '#ffc0d4', 'Kaushan', 18],
  holo: ['#07060f', '#b98cff', '#8ef0ff', 'Audiowide', 18, { cool: '#ff8ad8' }],
  niewazkosc: ['#05060f', '#5f8dff', '#c0a8ff', 'Unbounded', 18],
  gladiator: ['#120a06', '#c8402a', '#f0bd68', 'Cinzel', 8],
  szczyt: ['#080f1a', '#f0a638', '#ffd691', 'Russo', 12, { cool: '#4d79a8' }],
  faraon: ['#0f0a04', '#dba32c', '#ffe08c', 'Cinzel', 8, { cool: '#1c8c95' }],
  steampunk: ['#120b06', '#cd7f36', '#f2be82', 'Metamorphous', 10],
  aurora: ['#04100f', '#2fd090', '#a0b4ff', 'Metamorphous', 18, { cool: '#6a56c8' }],
  samuraj: ['#0d0405', '#d92a2a', '#f0b877', 'Shojumaru', 6],
  burza: ['#050e14', '#35b9e2', '#b2ecff', 'Strike', 8],
  mroz: ['#04121e', '#4fbdf0', '#cdf0ff', 'Russo', 14],
  jesien: ['#130a05', '#e8741c', '#ffc065', 'Lobster', 16],
  otchlan: ['#02050f', '#3f7dff', '#ff8be8', 'TiltNeon', 18, { cool: '#8a3cc8' }],
  katedra: ['#0b0612', '#a65fe0', '#ffd36b', 'Pirata', 8, { logo: 'hue-rotate(262deg) saturate(1.2) brightness(1.2)' }],
  predkosc: ['#080616', '#8a4bff', '#6fd4ff', 'Faster', 8],
  krol: ['#0f0906', '#d8a532', '#ffe19a', 'Cinzel', 12, { cool: '#9c1f34' }],
  diament: ['#090b0f', '#9cc7e6', '#eef8ff', 'Gemstones', 12],
  smok: ['#0c0504', '#f05a12', '#ffb445', 'Rocker', 8],
  dziura: ['#050302', '#ff8420', '#ffcf8a', 'Unbounded', 18],
  kod: ['#020a05', '#25d366', '#8cffb4', 'Terminal', 2],
  cyborg: ['#070c11', '#22c3dd', '#ffa65c', 'SairaStencil', 5],
  ulica: ['#070b14', '#f5437f', '#5fe0d8', 'Spray', 8, { cool: '#1b8f92' }],
  ninja: ['#070710', '#d9283a', '#9db2e6', 'Brush', 6, { cool: '#2d3f7c' }],
  krysztal: ['#02131a', '#19c3c8', '#98f7ee', 'Gemstones', 12],
  las: ['#050f09', '#58b84a', '#d3f08a', 'Medieval', 14],
  pustynia: ['#140a05', '#ea7c26', '#ffcf8f', 'Cinzel', 10],
  ksiezyc: ['#090b0f', '#a9b6c6', '#e8eef6', 'Moonrocks', 16],
  bestia: ['#0b0405', '#e02424', '#ff9b52', 'Dirt', 5],
  arcade: ['#0b0518', '#a14bff', '#ffae3d', 'PressStart', 4, { logo: 'hue-rotate(262deg) saturate(1.2) brightness(1.2)' }],
  poligon: ['#0b0d07', '#8fa04a', '#dcd3a0', 'SairaStencil', 6],
  komandos: ['#040a06', '#3ddc6a', '#c4ffd0', 'Oxanium', 4, { cool: '#3c6b4a' }],
  pancerny: ['#0d0b08', '#d98a35', '#e6d2a8', 'SairaStencil', 5, { cool: '#6d6a52' }],
  mysliwiec: ['#060b13', '#ff7a2c', '#a9d4ff', 'Russo', 10, { cool: '#4f7fb0' }],
  general: ['#0a0c08', '#d8a93a', '#ffe7a6', 'Cinzel', 8, { cool: '#4f6138' }],
  marszalek: ['#100406', '#d62a3c', '#ffd987', 'Cinzel', 8, { cool: '#a07a2c' }],
  sylwester: ['#0b0805', '#dfab3c', '#ffe5a3', 'Limelight', 14],
  nowyrok: ['#060a16', '#e6ae3e', '#ffe2a0', 'Unbounded', 14, { cool: '#3057b8' }],
  krolowie: ['#040a1a', '#e3b04a', '#ffe6ab', 'Cinzel', 12, { cool: '#2c4fa3' }],
  walentynki: ['#110306', '#e0203f', '#ff93a6', 'Lobster', 18],
  paczek: ['#140a0c', '#ef6f9f', '#ffd0a6', 'CherryBomb', 18, { cool: '#a0572c' }],
  kobiety: ['#110612', '#d8439c', '#ffb1dc', 'Kaushan', 18],
  mezczyzn: ['#0f0a07', '#d08435', '#f0c38b', 'SairaStencil', 6],
  patryk: ['#040f07', '#38a848', '#f0ce62', 'Medieval', 12],
  wiosna: ['#071009', '#6fb83c', '#ffc6dc', 'Pacifico', 18],
  prima: ['#0b0613', '#9a48ec', '#86f05c', 'Rocker', 10, { logo: 'hue-rotate(262deg) saturate(1.2) brightness(1.2)' }],
  wielkanoc: ['#110c08', '#dcab4c', '#ffdcb5', 'Lobster', 18, { cool: '#8f6bb0' }],
  maj3: ['#120507', '#dc1f3a', '#ffffff', 'Cinzel', 10],
  matki: ['#130a0c', '#e47c93', '#ffd2ca', 'Pacifico', 18],
  dziecko: ['#0a0e1a', '#f77f2c', '#ffd15c', 'CherryBomb', 16, { cool: '#2f78c8' }],
  lato: ['#06101a', '#ff8a3a', '#7de6e2', 'Pacifico', 18, { cool: '#138f9c' }],
  halloween: ['#0b0610', '#ff7a14', '#ffb95e', 'Pirata', 8, { cool: '#6a2fa8' }],
  listopad11: ['#110406', '#d61d35', '#f4f4f6', 'Cinzel', 8],
  dziekczynienie: ['#120a05', '#d9802b', '#ffcb86', 'Medieval', 14],
  mikolajki: ['#120506', '#db2b31', '#ffd59a', 'Kaushan', 16],
  swieta: ['#040d0a', '#d9a441', '#ffe3a6', 'Lobster', 14, { cool: '#1f6b45' }],
  babcia: ['#120b06', '#d98f3c', '#ffd9a0', 'Pacifico', 18],
  pizza: ['#120704', '#e8501e', '#ffc65a', 'Righteous', 16],
  smigus: ['#031426', '#2aa4f4', '#a8e6ff', 'Righteous', 18],
  kupala: ['#0a0d08', '#f0812a', '#d8ec8e', 'Medieval', 14, { cool: '#4a7a3c' }],
  ojciec: ['#0f0b08', '#c9773a', '#e6c8a2', 'SairaStencil', 6, { cool: '#6d6a68' }],
  pies: ['#100b06', '#d99432', '#ffdc9c', 'Russo', 14],
  przyjazn: ['#0a0d12', '#f07a32', '#7fdcd6', 'Unbounded', 14, { cool: '#1f7f86' }],
  wojsko: ['#0a0d07', '#8fa23c', '#e0dca0', 'SairaStencil', 4],
  chlopak: ['#060a14', '#3a82f6', '#a9d0ff', 'Strike', 8],
  kawa: ['#0f0906', '#c47f42', '#f3d2a6', 'Lobster', 16],
  andrzejki: ['#0d0714', '#b06cf0', '#ffd27a', 'Metamorphous', 12, { logo: 'hue-rotate(262deg) saturate(1.2) brightness(1.2)' }],
  barborka: ['#090807', '#e8b020', '#ffe59a', 'SairaStencil', 6, { cool: '#5a564e' }],
  nnn: ['#070b11', '#6fa8d8', '#dcecff', 'Russo', 6]
};

const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const hex = c => '#' + c.map(v => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('');
const mix = (a, b, t) => hex(rgb(a).map((v, i) => v + (rgb(b)[i] - v) * t));
const rgba = (h, a) => `rgba(${rgb(h).join(',')},${a})`;
const lum = h => { const [r, g, b] = rgb(h).map(v => (v /= 255) <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * r + .7152 * g + .0722 * b; };

/** Filtr CSS, który z pomarańczu logo robi kolor motywu. Chrom w napisie jest szary, więc zostaje szary. */
const LOGO = [255, 112, 26];
const mul = (m, c) => [0, 3, 6].map(i => Math.max(0, Math.min(255, m[i] * c[0] + m[i + 1] * c[1] + m[i + 2] * c[2])));
const hue = d => { const a = d * Math.PI / 180, c = Math.cos(a), s = Math.sin(a); return [.213 + c * .787 - s * .213, .715 - c * .715 - s * .715, .072 - c * .072 + s * .928, .213 - c * .213 + s * .143, .715 + c * .285 + s * .14, .072 - c * .072 - s * .283, .213 - c * .213 - s * .787, .715 - c * .715 + s * .715, .072 + c * .928 + s * .072]; };
const sat = s => [.213 + .787 * s, .715 - .715 * s, .072 - .072 * s, .213 - .213 * s, .715 + .285 * s, .072 - .072 * s, .213 - .213 * s, .715 - .715 * s, .072 + .928 * s];
function logo(to) {
  const want = rgb(to); let best = [1e9];
  for (let h = 0; h < 360; h += 4) for (const s of [.2, .4, .6, .8, 1, 1.3, 1.6]) for (const b of [.9, 1, 1.1, 1.2, 1.35]) {
    const c = mul(sat(s), mul(hue(h), LOGO)).map(v => Math.min(255, v * b)), e = c.reduce((a, v, i) => a + (v - want[i]) ** 2, 0) + (b - 1) ** 2 * 3000;
    if (e < best[0]) best = [e, `hue-rotate(${h}deg) saturate(${s}) brightness(${b})`];
  }
  return best[1];
}

let css = '/* Plik tworzy scripts/theme-art/palety.mjs. Nie zmieniaj go ręcznie: popraw tabelę w skrypcie i uruchom go ponownie. */\n';
for (const [id, [bg, or, or2, font, r, o = {}]] of Object.entries(T)) {
  const cool = o.cool || or, ink = mix(bg, '#000000', .5), onOr = lum(or) > .2 ? ink : '#ffffff';
  const v = {
    '--bg': bg, '--card': rgba(mix(bg, cool, .07), .8), '--card2': mix(bg, cool, .17), '--line': rgba(mix(or2, cool, .35), .24), '--line2': rgba(mix(or2, cool, .25), .46),
    '--sheet': mix(bg, cool, .06), '--nav': rgba(bg, .93), '--track': mix(bg, cool, .3), '--or': or, '--or2': or2, '--or-dim': mix(bg, or, .22), '--or-line': rgba(or, .6),
    '--cream': mix('#ffffff', or2, .1), '--text': mix('#ffffff', or2, .05), '--muted': mix(mix('#ffffff', cool, .2), bg, .2), '--dim': mix(mix('#ffffff', cool, .3), bg, .58), '--faint': mix(mix('#ffffff', cool, .25), bg, .36),
    '--g1': mix(bg, cool, .14), '--g2': mix(bg, cool, .5), '--g3': mix(or, bg, .12), '--glow': rgba(or, .42), '--veil': rgba(bg, .58), '--hero-veil': rgba(bg, .84),
    '--warm': mix(or2, '#ffffff', .3), '--warm2': mix(or2, '#ffffff', .5), '--on-or': onOr, '--on-cream': ink, '--streak-ink': onOr,
    '--r': r + 'px', '--shadow': `0 10px 26px rgba(0,0,0,.42), inset 0 1px 0 ${rgba(or2, .1)}`,
    '--display': `${font}, "Arial Black", sans-serif`, '--wm': o.logo || logo(or),
    '--ink': `linear-gradient(180deg, #ffffff 8%, ${or2} 40%, ${mix(or, or2, .3)} 57%, ${mix(or2, '#ffffff', .4)} 63%, ${mix(or, or2, .35)} 95%)`, '--tex': `url('./assets/ink/${id}.webp')`,
    '--shine': 'rgba(255,255,255,.2)', '--shade': 'rgba(0,0,0,.08)', '--rim': rgba(mix(or2, '#ffffff', .7), .85), '--deep': mix(bg, or, .42), '--edge': rgba(ink, .95),
    '--art': `url('./assets/themes/${id}.webp')`, '--emblem': `url('./assets/emblems/${id}.webp')`
  };
  css += `[data-theme="${id}"] { ${Object.entries(v).map(([k, x]) => `${k}: ${x};`).join(' ')} }\n`;
}
writeFileSync(new URL('../../src/theme-palettes.css', import.meta.url), css);
console.log(Object.keys(T).length, 'motywów');
