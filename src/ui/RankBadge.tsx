import type { Insignia, Rank, UsInsignia } from '../data/ranks';

const IMG = import.meta.glob<string>('../assets/ranks/*.webp', { eager: true, query: '?url', import: 'default' });
const img = (id: string) => IMG[`../assets/ranks/${id}.webp`];

const star = (cx: number, cy: number, r: number) => 'M' + Array.from({ length: 10 }, (_, i) => {
  const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * .42 : r;
  return (cx + q * Math.cos(a)).toFixed(1) + ' ' + (cy + q * Math.sin(a)).toFixed(1);
}).join('L') + 'z';
interface Mark { d: string; line?: number; dark?: boolean }

/** Wojsko Polskie, od dołu naramiennika: wężyk albo belki, potem krokiewki, na górze gwiazdki. */
function plMarks(x: Insignia): Mark[] {
  const out: Mark[] = [];
  let y = 98;
  if (x.braid) { out.push({ d: 'M12 95l8-9 8 9 8-9 8 9 8-9 8 9', line: 4 }, { d: 'M12 103h48', line: 4 }); y = 78; }
  for (let i = 0; i < (x.bars || 0); i++) { out.push({ d: `M15 ${y - 6}h42v6h-42z` }); y -= 11; }
  for (let i = 0; i < (x.chevrons || 0); i++) { out.push({ d: `M15 ${y - 6}l21-13 21 13v8l-21-13-21 13z` }); y -= 14; }
  if (x.chevrons) y -= 8;
  const n = x.stars || 0, step = n > 3 ? 15 : 18, r = n > 3 ? 7.5 : 9;
  for (let i = 0; i < n; i++) out.push({ d: star(36, y - r - i * step, r) });
  if (x.batons) out.push({ d: 'M17 70l31-40 6 5-31 40z' }, { d: 'M55 70L24 30l-6 5 31 40z' });
  return out;
}

const wings = (cx: number, cy: number, k: number) => {
  const pts: [number, number][] = [[0, -9], [3, -12], [6, -9], [4, -6], [9, -4], [26, -14], [24, -6], [20, -5], [20, 0], [15, 0], [14, 5], [8, 4], [5, 8], [7, 15], [0, 12]];
  const all = [...pts, ...pts.slice(1, -1).filter(p => p[1] !== -12 && !(p[0] === 6 && p[1] === -9)).reverse().map(([a, b]) => [-a, b] as [number, number])];
  return 'M' + all.map(([a, b]) => `${(cx + a * k).toFixed(1)} ${(cy + b * k).toFixed(1)}`).join('L') + 'z';
};
const LEAF = 'M36 28c5 3 7 7 5 11 6-3 12-1 14 5-4 0-6 2-6 5 6-1 10 3 9 10-5-3-9-2-12 1 3 3 3 8-1 11-2-4-4-6-7-6l2 19h-8l2-19c-3 0-5 2-7 6-4-3-4-8-1-11-3-3-7-4-12-1-1-7 3-11 9-10 0-3-2-5-6-5 2-6 8-8 14-5-2-4 0-8 5-11z';

/** US Army: podoficerowie noszą belki i łuki, oficerowie sztabki, liść, orła i gwiazdy. */
function usMarks(x: UsInsignia): Mark[] {
  const out: Mark[] = [];
  if (x.up) {
    const top = 56 - (x.up - 1) * 4 - (x.down || 0) * 4;
    for (let i = 0; i < x.up; i++) out.push({ d: `M12 ${top + i * 9}L36 ${top - 18 + i * 9}L60 ${top + i * 9}`, line: 5 });
    const base = top + (x.up - 1) * 9 + (x.mark ? 17 : 9);
    for (let i = 0; i < (x.down || 0); i++) out.push({ d: `M12 ${base + i * 9}Q36 ${base + 20 + i * 9} 60 ${base + i * 9}`, line: 5 });
    const my = top + (x.up - 1) * 9 + 9;
    if (x.mark === 'diamond') out.push({ d: `M36 ${my - 9}l7 9-7 9-7-9z` });
    if (x.mark === 'star' || x.mark === 'wreath') out.push({ d: star(36, my, x.mark === 'wreath' ? 6.5 : 9) });
    if (x.mark === 'wreath') out.push({ d: `M30 ${my - 9}a11 11 0 0 0 4 20M42 ${my - 9}a11 11 0 0 1-4 20`, line: 2.6 });
    if (x.mark === 'eagle') out.push({ d: wings(36, my, .55) }, { d: star(20, my + 5, 4) }, { d: star(52, my + 5, 4) });
  }
  if (x.spec) out.push({ d: 'M16 42Q36 26 56 42L56 62L36 82L16 62z', line: 4 }, { d: wings(36, 55, .62) });
  if (x.squares) {
    out.push({ d: 'M27 26h18v64H27z' });
    if (x.squares === 5) out.push({ d: 'M34.5 28h3v60h-3z', dark: true });
    else for (let i = 0, n = x.squares; i < n; i++) out.push({ d: `M31.5 ${58 - (n * 14 - 5) / 2 + i * 14}h9v9h-9z`, dark: true });
  }
  if (x.bar === 1) out.push({ d: 'M28 34h16v48H28z' });
  if (x.bar === 2) out.push({ d: 'M17 34h14v48H17z' }, { d: 'M41 34h14v48H41z' }, { d: 'M31 42h10v5H31z' }, { d: 'M31 69h10v5H31z' });
  if (x.leaf) out.push({ d: LEAF });
  if (x.eagle) out.push({ d: wings(36, 56, 1) });
  const n = x.stars || 0;
  if (n === 5) for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + i * Math.PI * .4; out.push({ d: star(36 + 15 * Math.cos(a), 58 + 15 * Math.sin(a), 8.5) }); }
  else for (let i = 0; i < n; i++) out.push({ d: star(36, 58 + (n - 1) * 9 - i * 18, 9) });
  return out;
}

const METAL = { s: ['#ffffff', '#b9c2cc', '#66717d'], g: ['#fff3c4', '#e0a92e', '#8a5a10'] };

/** Odznaka rangi: naramiennik z metalowymi dystynkcjami albo zdjęcie metalowej odznaki. */
export default function RankBadge({ rank, size = 44, off = false }: { rank: Rank; size?: number; off?: boolean }) {
  const dim = off ? { filter: 'grayscale(1)', opacity: .4 } : undefined;
  const over = rank.over ? <i className="rank-over" style={{ fontSize: Math.max(10, size * .2) }}>★{rank.over}</i> : null;
  if (rank.img) return <span className="rank-wrap" style={{ width: size, height: size }}><img className="rank-badge" src={img(rank.img)} width={size} height={size} alt={rank.name} loading="lazy" style={dim} />{over}</span>;
  const us = rank.us, gold = us ? !!(us.gold || us.up || us.spec) : rank.ins?.braid, m = gold ? 'g' : 's', id = 'rk-' + m, cloth = us ? 'rk-navy' : 'rk-cloth';
  const [a, b, c] = METAL[m];
  return (
    <span className="rank-wrap" style={{ width: size * .64, height: size }}>
      <svg className="rank-badge" viewBox="0 0 72 112" width={size * .64} height={size} role="img" aria-label={rank.name} style={dim}>
        <defs>
          <linearGradient id={id} gradientUnits="userSpaceOnUse" x1="12" y1="8" x2="60" y2="106"><stop offset="0" stopColor={a} /><stop offset=".3" stopColor={b} /><stop offset=".48" stopColor={a} /><stop offset=".62" stopColor={c} /><stop offset=".8" stopColor={b} /><stop offset="1" stopColor={a} /></linearGradient>
          <linearGradient id={cloth} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={us ? '#2b3550' : '#3c4433'} /><stop offset="1" stopColor={us ? '#0b0f1c' : '#14180f'} /></linearGradient>
        </defs>
        <path d="M36 3l26 13a7 7 0 0 1 4 6v80a7 7 0 0 1-7 7H13a7 7 0 0 1-7-7V22a7 7 0 0 1 4-6z" fill={`url(#${cloth})`} stroke={`url(#${id})`} strokeWidth="2.5" />
        <circle cx="36" cy="15" r="4" fill={`url(#${id})`} />
        <g stroke="#000" strokeOpacity=".45" strokeWidth=".8">{(us ? usMarks(us) : plMarks(rank.ins || {})).map((x, i) => x.line
          ? <path key={i} d={x.d} fill="none" stroke={`url(#${id})`} strokeOpacity="1" strokeWidth={x.line} strokeLinejoin="round" />
          : <path key={i} d={x.d} fill={x.dark ? '#0b0f1c' : `url(#${id})`} />)}</g>
      </svg>{over}
    </span>
  );
}
