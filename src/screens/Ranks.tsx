import { useMemo } from 'react';
import { update, useStore } from '../store';
import { computeGame, workoutXp, xpForLevel } from '../logic/game';
import { PATHS, STAR_EVERY, TOP, pathById, rankIndex, rankName, starsFor } from '../data/ranks';
import { titleBadges } from '../logic/titles';
import { THEMES, ownedThemes } from '../logic/themes';
import RankBadge from '../ui/RankBadge';
import { Sheet } from '../ui/common';
import { haptic } from '../native';
import { ThemeThumb } from './Themes';

const LVL_THEMES = THEMES.filter(t => t.unit === 'LV');
const sumXp = (from: number, to: number) => { let s = 0; for (let l = from; l < to; l++) s += xpForLevel(l); return s; };

const trainings = (n: number) => n + (n === 1 ? ' trening' : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? ' treningi' : ' treningów');

/** Rangi: wybór ścieżki i tytułu, droga do awansu i motywy, które czekają na kolejnych poziomach. */
export default function Ranks({ onClose }: { onClose: () => void }) {
  const st = useStore(s => s);
  const g = useMemo(() => computeGame(st), [st]);
  const own = ownedThemes(st, g.stats);
  const path = pathById(st.settings.rankPath), ranks = path.ranks;
  const idx = rankIndex(g.level, path.id), cur = g.rank, next = ranks[idx + 1];
  const star = starsFor(g.level), fromLvl = next ? cur.lvl : TOP + star * STAR_EVERY, toLvl = next ? next.lvl : fromLvl + STAR_EVERY;
  const left = sumXp(g.level, toLvl) - g.xpInLevel;
  const last = g.facts.slice(-10), avg = last.length ? last.reduce((a, f) => a + workoutXp(f), 0) / last.length : 0;
  const titles = titleBadges(g.badges);
  return (
    <Sheet title="Rangi" onClose={onClose}>
      <div className="pills mb12">{PATHS.map(x => (
        <button key={x.id} className={'pill' + (x.id === path.id ? ' on' : '')} onClick={() => { update(s => { s.settings.rankPath = x.id; }); haptic('light'); }}>{x.icon} {x.name}</button>
      ))}</div>
      <div className="card center">
        <RankBadge rank={cur} size={124} />
        <div className="display h2 mt8">{rankName(cur)}</div>
        <div className="or" style={{ fontWeight: 800 }}>{cur.nick} · LV {g.level}</div>
        {g.title && <div className="small">Tytuł: <b>{g.title}</b></div>}
        <p className="small muted">{cur.line}</p>
        <div className="bdg-bar big"><i style={{ width: Math.max(0, Math.min(100, (1 - left / sumXp(fromLvl, toLvl)) * 100)) + '%' }} /></div>
        <div className="small mt8">{next ? 'Do awansu na ' : 'Do kolejnej gwiazdki '}<b>{next ? next.name : '★' + (star + 1)}</b>: {left.toLocaleString('pl-PL')} XP{avg ? `, ok. ${trainings(Math.ceil(left / avg))}` : ''}</div>
      </div>
      <p className="small muted">{path.about} Ścieżkę zmienisz, kiedy chcesz: poziom i motywy zostają. Po {TOP} poziomie dostajesz gwiazdkę co {STAR_EVERY} poziomy.</p>

      <div className="sec-title">Tytuł</div>
      <div className="mb12">
        {titles.length ? <div className="pills">
          <button className={'pill' + (g.title ? '' : ' on')} onClick={() => update(s => { delete s.settings.title; })}>Bez tytułu</button>
          {titles.map(b => <button key={b.badge.id} className={'pill' + (st.settings.title === b.badge.id ? ' on' : '')} onClick={() => { update(s => { s.settings.title = b.badge.id; }); haptic('light'); }}>{b.badge.icon} {b.badge.name}</button>)}
        </div> : <div className="small muted">Każda odznaka na poziomie złota daje tytuł, który pokażesz na Dziś i w lidze.</div>}
      </div>

      {ranks.map((x, i) => {
        const themes = LVL_THEMES.filter(t => t.goal >= x.lvl && t.goal < (ranks[i + 1]?.lvl ?? Infinity)), show = themes.find(t => !t.hint);
        return (
          <div key={x.lvl}>
            {(i === 0 || x.group !== ranks[i - 1].group) && <div className="sec-title">{x.group || path.name}</div>}
            <div className="li" style={i === idx ? { borderColor: 'var(--or)' } : undefined}>
              <RankBadge rank={x} size={x.img ? 58 : 52} off={i > idx} />
              <div className="grow">
                <div className="t">{x.name}{i === idx && <span className="badge-mini">Ty</span>}</div>
                <div className="s">LV {x.lvl} · {x.nick}</div>
                {themes.map(t => <div key={t.id} className="s or">🎨 {own.has(t.id) ? 'masz motyw' : 'motyw'} {t.hint && !own.has(t.id) ? '???' : t.name}{t.goal > x.lvl ? ` (LV ${t.goal})` : ''}</div>)}
              </div>
              {show && <span className="rank-thumb"><ThemeThumb t={show} /></span>}
            </div>
          </div>
        );
      })}
    </Sheet>
  );
}
