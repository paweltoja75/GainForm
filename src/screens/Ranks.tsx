import { useMemo } from 'react';
import { useStore } from '../store';
import { computeGame, workoutXp, xpForLevel } from '../logic/game';
import { CORPS, RANKS, rankIndex } from '../data/ranks';
import { THEMES, ownedThemes } from '../logic/themes';
import RankBadge from '../ui/RankBadge';
import { Sheet } from '../ui/common';
import { ThemeThumb } from './Themes';

const LVL_THEMES = THEMES.filter(t => t.unit === 'LV');

/** Drabinka stopni: gdzie jestem, ile brakuje do awansu i jakie motywy czekają po drodze. */
export default function Ranks({ onClose }: { onClose: () => void }) {
  const st = useStore(s => s);
  const g = useMemo(() => computeGame(st), [st]);
  const own = ownedThemes(st, g.stats);
  const idx = rankIndex(g.level), cur = RANKS[idx], next = RANKS[idx + 1];
  let left = -g.xpInLevel;
  if (next) for (let l = g.level; l < next.lvl; l++) left += xpForLevel(l);
  const last = g.facts.slice(-10), avg = last.length ? last.reduce((a, f) => a + workoutXp(f), 0) / last.length : 0;
  const span = next ? Array.from({ length: next.lvl - cur.lvl }, (_, i) => xpForLevel(cur.lvl + i)).reduce((a, b) => a + b, 0) : 1;
  return (
    <Sheet title="Stopnie" onClose={onClose}>
      <div className="card center">
        <RankBadge rank={cur} size={112} />
        <div className="display h2 mt8">{cur.name}</div>
        <div className="or" style={{ fontWeight: 800 }}>{cur.nick} · LV {g.level}</div>
        <p className="small muted">{cur.line}</p>
        {next ? <>
          <div className="bdg-bar big"><i style={{ width: Math.max(0, Math.min(100, (1 - left / span) * 100)) + '%' }} /></div>
          <div className="small mt8">Do awansu na <b>{next.name}</b>: {left.toLocaleString('pl-PL')} XP{avg ? `, czyli treningów: ok. ${Math.ceil(left / avg)}` : ''}</div>
        </> : <div className="small">Wyżej już nic nie ma.</div>}
      </div>
      <p className="small muted">Stopień rośnie z poziomem, a poziom z treningów: serie, tonaż, rekordy i misje. Stopnia nie da się stracić przez przerwę. Po drodze odblokowujesz motywy.</p>
      {CORPS.map(([c, label]) => <div key={c}>
        <div className="sec-title">{label}</div>
        {RANKS.map((x, i) => x.corps !== c ? null : (
          <div key={x.name} className="li" style={i === idx ? { borderColor: 'var(--or)' } : undefined}>
            <RankBadge rank={x} size={52} off={i > idx} />
            <div className="grow">
              <div className="t">{x.name}{i === idx && <span className="badge-mini">Ty</span>}</div>
              <div className="s">LV {x.lvl} · {x.nick}</div>
              {LVL_THEMES.filter(t => t.goal >= x.lvl && t.goal < (RANKS[i + 1]?.lvl ?? Infinity)).map(t => {
                const secret = !!t.hint && !own.has(t.id);
                return <div key={t.id} className="s or">🎨 {own.has(t.id) ? 'masz motyw' : 'motyw'} {secret ? '???' : t.name}{t.goal > x.lvl ? ` (LV ${t.goal})` : ''}</div>;
              })}
            </div>
            {LVL_THEMES.filter(t => t.goal === x.lvl && !t.hint).map(t => <span key={t.id} className="rank-thumb"><ThemeThumb t={t} /></span>)}
          </div>
        ))}
      </div>)}
    </Sheet>
  );
}
