import { useMemo, useState } from 'react';
import { getState, update, useStore } from '../store';
import { computeGame } from '../logic/game';
import { RARITY, THEMES, applyTheme, ownedThemes, previewTheme, themeById, themePct, themeStage, type Theme } from '../logic/themes';
import type { Stats } from '../logic/stats';
import { eventLabel, nextEvent } from '../logic/events';
import { feastById } from '../data/feasts';
import { haptic } from '../native';
import { I, Sheet, Toggle, toast } from '../ui/common';

const num = (v: number) => (Math.floor(v * 10 + 1e-6) / 10).toLocaleString('pl-PL');
export function wearTheme(t: Theme) {
  update(s => { s.settings.theme = t.id; });
  applyTheme(t.id); haptic('success'); toast('🎨 Motyw: ' + t.name);
}

/** Miniatura: prawdziwe tło, czcionka i kolory motywu (atrybut data-theme działa też na fragmencie strony). */
export function ThemeThumb({ t, big = false, stage, reveal = false }: { t: Theme; big?: boolean; stage?: number; reveal?: boolean }) {
  return (
    <span className={'theme-thumb' + (big ? ' big' : '') + (reveal ? ' reveal' : '')} data-theme={t.id} data-stage={stage || undefined}>
      <span className="tt-name">{t.name}</span>
      <span className="tt-card"><i /><i /></span>
      <span className="tt-btn" />
      {big && <i className="emblem" />}
    </span>
  );
}
export const Rarity = ({ t }: { t: Theme }) => <span className={'rar r' + t.rare}>{RARITY[t.rare]}</span>;
const Secret = ({ big = false }: { big?: boolean }) => <span className={'theme-thumb secret' + (big ? ' big' : '')}><b>?</b></span>;

/** Etapy ewoluującego motywu: zdobyte w kolorze, reszta przygaszona. */
function Stages({ t, stats }: { t: Theme; stats: Stats }) {
  return (
    <div className="stages mt12">{t.stages!.map((x, i) => (
      <span key={x} className={t.value(stats) >= x ? '' : 'off'}><ThemeThumb t={t} stage={i + 1} /><b className="tiny">{t.stageNames?.[i]}</b><br /><span className="tiny muted">{x} {t.unit}</span></span>
    ))}</div>
  );
}

/** Pozycja „Motywy aplikacji” (Liga i Profil) razem z galerią. */
export function ThemesRow() {
  const st = useStore(s => s);
  const [open, setOpen] = useState(false);
  const stats = useMemo(() => computeGame(st).stats, [st]);
  const own = ownedThemes(st, stats), cur = themeById(st.settings.theme);
  const next = THEMES.filter(t => !own.has(t.id) && !t.hint && !t.event).sort((a, b) => themePct(b, stats) - themePct(a, stats))[0];
  return (
    <>
      <button className="card row" style={{ width: '100%', textAlign: 'left' }} onClick={() => setOpen(true)}>
        <span style={{ fontSize: 24 }}>🎨</span><span className="grow"><b>Motywy aplikacji: {cur.name}</b><br /><span className="tiny muted">{own.size} z {THEMES.length} odblokowanych{next ? ` · najbliżej: ${next.name} (${Math.floor(themePct(next, stats) * 100)}%)` : ''}</span></span><span className="or">{I.next}</span>
      </button>
      {open && <Gallery stats={stats} own={own} onClose={() => setOpen(false)} />}
    </>
  );
}

function Gallery({ stats, own, onClose }: { stats: Stats; own: Set<string>; onClose: () => void }) {
  const cur = useStore(s => s.settings.theme) || 'classic', still = useStore(s => s.settings.themeStill);
  const [sel, setSel] = useState<Theme | null>(null);
  const [trying, setTrying] = useState<Theme | null>(null);
  const saved = () => getState().settings.theme;
  const stop = () => { applyTheme(saved()); setTrying(null); };
  if (trying) return <button className="try-bar" onClick={stop}><span>👀 Przymierzasz: <b>{trying.name}</b></span><b>Wróć</b></button>;
  const full = THEMES.filter(t => t.full || t.id === 'classic'), mine = full.filter(t => own.has(t.id)), locked = full.filter(t => !own.has(t.id));
  const todo = locked.filter(t => !t.hint && !t.event).sort((a, b) => themePct(b, stats) - themePct(a, stats)), secret = locked.filter(t => t.hint);
  const events = locked.filter(t => t.event).map(t => ({ t, days: nextEvent(t.id).days })).sort((a, b) => a.days - b.days).map(x => x.t);
  // Ukryty motyw zdradza tylko procent, bo sama jednostka podpowiedziałaby warunek.
  const progress = (t: Theme) => t.hint ? Math.floor(themePct(t, stats) * 100) + '%' : `${num(t.value(stats))} / ${num(t.goal)} ${t.unit}`;
  const grid = (list: Theme[]) => (
    <div className="theme-grid">{list.map(t => {
      const ok = own.has(t.id), on = cur === t.id, hid = !ok && !!t.hint;
      return (
        <button key={t.id} className={'theme-card' + (on ? ' on' : '') + (ok || hid ? '' : ' locked')} onClick={() => ok && !(on && t.stages) ? wearTheme(t) : setSel(t)}>
          <span className="tt-wrap">{hid ? <Secret /> : <ThemeThumb t={t} stage={themeStage(t, stats)} />}<Rarity t={t} /></span>
          <b className="small">{ok ? '' : '🔒 '}{hid ? '???' : t.name}</b>
          {ok ? <span className="tiny muted">{on ? '✓ używany' : 'dotknij, aby założyć'}{t.stages && <><br />etap {themeStage(t, stats)} z {t.stages.length}</>}</span>
            : t.event ? <span className="tiny muted">{eventLabel(t.id)}</span>
            : <><span className="bdg-bar"><i style={{ width: themePct(t, stats) * 100 + '%' }} /></span><span className="tiny muted">{progress(t)}</span></>}
        </button>);
    })}</div>
  );
  const have = !!sel && own.has(sel.id), hid = !!sel && !have && !!sel.hint;
  return (
    <>
      <Sheet title="Motywy aplikacji" onClose={onClose}>
        <p className="small muted" style={{ marginTop: 0 }}>Każdy motyw odblokowuje coś innego: ciężkie treningi, sen, woda, kroki, medytacja. Raz zdobyty zostaje na zawsze.</p>
        <div className="set-row"><div className="t">Ruch w tle<div className="s">bąbelki, śnieg, iskry; w trakcie treningu zawsze wyłączony</div></div><Toggle on={!still} onChange={v => update(s => { s.settings.themeStill = !v; })} label="Ruch w tle" /></div>
        <div className="sec-title">Twoje ({mine.length})</div>
        {grid(mine)}
        {!!todo.length && <><div className="sec-title">Do zdobycia, od najbliższego</div>{grid(todo)}</>}
        {!!events.length && <><div className="sec-title">Święta i wydarzenia</div><p className="small muted" style={{ marginTop: 0 }}>Wystarczy otworzyć aplikację w tym dniu. Motyw zostaje na zawsze, a jak przegapisz, wróci za rok. Na ekranie Dziś czeka wtedy też wyzwanie.</p>{grid(events)}</>}
        {!!secret.length && <><div className="sec-title">Ukryte</div>{grid(secret)}</>}
        <div className="sec-title">Kolory za ligę sezonu</div>
        {grid(THEMES.filter(t => !t.full && t.id !== 'classic'))}
      </Sheet>
      {sel && <Sheet onClose={() => setSel(null)} title={hid ? '❔ Ukryty motyw' : (have ? '' : '🔒 ') + sel.name}>
        {hid ? <Secret big /> : <ThemeThumb t={sel} big stage={have ? themeStage(sel, stats) : sel.stages?.length} />}
        <div className="mt8"><Rarity t={sel} /></div>
        <p style={{ fontWeight: 800, marginBottom: 4 }}>{hid ? sel.hint : sel.how}{sel.event && !have && `: ${eventLabel(sel.id)}`}</p>
        <p className="small muted" style={{ marginTop: 0 }}>{hid ? 'Co to jest, zobaczysz po odblokowaniu.' : sel.why}</p>
        {sel.event && feastById(sel.id) && <p className="small" style={{ marginTop: 0 }}>{feastById(sel.id)!.icon} Wyzwanie: <b>{feastById(sel.id)!.title}</b></p>}
        {sel.stages && <Stages t={sel} stats={stats} />}
        {!have && !sel.event && <><div className="bdg-bar big"><i style={{ width: themePct(sel, stats) * 100 + '%' }} /></div><div className="small mt8">{progress(sel)}</div></>}
        {!have && !hid && <button className="btn block mt12" onClick={() => { setTrying(sel); setSel(null); previewTheme(sel.id, saved, () => setTrying(null)); }}>👀 Przymierz na 12 sekund</button>}
      </Sheet>}
    </>
  );
}
