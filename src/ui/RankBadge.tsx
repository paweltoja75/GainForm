import type { Insignia, Rank } from '../data/ranks';

const star = (cx: number, cy: number, r: number) => 'M' + Array.from({ length: 10 }, (_, i) => {
  const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * .42 : r;
  return (cx + q * Math.cos(a)).toFixed(1) + ' ' + (cy + q * Math.sin(a)).toFixed(1);
}).join('L') + 'z';

/** Układa dystynkcje od dołu naramiennika: wężyk albo belki, potem krokiewki, na górze gwiazdki. */
function marks(x: Insignia) {
  const out: { d: string; line?: boolean }[] = [];
  let y = 98;
  if (x.braid) { out.push({ d: 'M12 95l8-9 8 9 8-9 8 9 8-9 8 9', line: true }, { d: 'M12 103h48', line: true }); y = 78; }
  for (let i = 0; i < (x.bars || 0); i++) { out.push({ d: `M15 ${y - 6}h42v6h-42z` }); y -= 11; }
  for (let i = 0; i < (x.chevrons || 0); i++) { out.push({ d: `M15 ${y - 6}l21-13 21 13v8l-21-13-21 13z` }); y -= 14; }
  if (x.chevrons) y -= 8;
  const n = x.stars || 0, step = n > 3 ? 15 : 18, r = n > 3 ? 7.5 : 9;
  for (let i = 0; i < n; i++) out.push({ d: star(36, y - r - i * step, r) });
  if (x.batons) out.push({ d: 'M17 70l31-40 6 5-31 40z' }, { d: 'M55 70L24 30l-6 5 31 40z' });
  return out;
}

/** Naramiennik z metalowymi dystynkcjami: srebro, a od generała złoto. */
export default function RankBadge({ rank, size = 44, off = false }: { rank: Rank; size?: number; off?: boolean }) {
  const gold = rank.corps === 'generalowie', id = gold ? 'rk-g' : 'rk-s';
  const [a, b, c] = gold ? ['#fff3c4', '#e0a92e', '#8a5a10'] : ['#ffffff', '#b9c2cc', '#66717d'];
  return (
    <svg className="rank-badge" viewBox="0 0 72 112" width={size * .64} height={size} role="img" aria-label={rank.name} style={off ? { filter: 'grayscale(1)', opacity: .4 } : undefined}>
      <defs>
        <linearGradient id={id} gradientUnits="userSpaceOnUse" x1="12" y1="8" x2="60" y2="106"><stop offset="0" stopColor={a} /><stop offset=".3" stopColor={b} /><stop offset=".48" stopColor={a} /><stop offset=".62" stopColor={c} /><stop offset=".8" stopColor={b} /><stop offset="1" stopColor={a} /></linearGradient>
        <linearGradient id="rk-cloth" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#3c4433" /><stop offset="1" stopColor="#14180f" /></linearGradient>
      </defs>
      <path d="M36 3l26 13a7 7 0 0 1 4 6v80a7 7 0 0 1-7 7H13a7 7 0 0 1-7-7V22a7 7 0 0 1 4-6z" fill="url(#rk-cloth)" stroke={`url(#${id})`} strokeWidth="2.5" />
      <circle cx="36" cy="15" r="4" fill={`url(#${id})`} />
      <g stroke="#000" strokeOpacity=".45" strokeWidth=".8">{marks(rank.ins).map((m, i) => m.line
        ? <path key={i} d={m.d} fill="none" stroke={`url(#${id})`} strokeOpacity="1" strokeWidth="4" strokeLinejoin="round" />
        : <path key={i} d={m.d} fill={`url(#${id})`} />)}</g>
    </svg>
  );
}
