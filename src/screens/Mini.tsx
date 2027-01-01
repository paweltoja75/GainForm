import { useState } from 'react';
import { useStore, update, todayStr } from '../store';
import { MINI, miniCfg, miniKey, miniState, type MiniMove } from '../logic/mini';
import { dni } from '../logic/game';
import { howTo } from '../data/exerciseHow';
import { NumInput, Sheet, toast } from '../ui/common';
import { haptic } from '../native';

/** Codzienne minimum w zadaniach dnia. */
export default function MiniCard({ tab }: { tab: 'todo' | 'done' }) {
  const st = useStore(s => s);
  const [open, setOpen] = useState(false);
  if (st.settings.mini?.off) return null;
  const m = miniState(st), d = MINI[m.move], done = m.today >= m.target;
  if ((tab === 'done') !== done && !open) return null;
  const set = (v: number) => update(s => { (s.questLog[todayStr()] ||= {})[miniKey(m.move)] = Math.max(0, Math.round(v)); });
  const manual = st.questLog[todayStr()]?.[miniKey(m.move)] || 0;
  const add = (n: number) => {
    set(manual + n); haptic(m.today < m.target && m.today + n >= m.target ? 'success' : 'light');
    if (!m.today && n > 0) toast(`🔥 Dzień zaliczony. ${m.streak + 1} ${dni(m.streak + 1)} z rzędu.`);
  };
  return <>
    <div className={'li mini' + (done ? ' done' : '')} onClick={() => setOpen(true)}>
      <div className="ico" style={{ background: done ? '#123d25' : 'var(--or-dim)' }}>{d.icon}</div>
      <div className="grow"><div className="t">Codzienne minimum: {d.name.toLowerCase()}</div>
        <div className="s">{m.today} / {m.target} {d.unit} · {m.streak ? `🔥 ${m.streak} ${dni(m.streak)} z rzędu` : 'nawet jedna seria się liczy'}</div></div>
      <button className="btn" onClick={e => { e.stopPropagation(); add(d.step); }} aria-label={`Dodaj ${d.step} ${d.unit}`}>+{d.step}</button>
    </div>
    {open && <MiniSheet onClose={() => setOpen(false)} manual={manual} onSet={set} />}
  </>;
}

function MiniSheet({ onClose, manual, onSet }: { onClose: () => void; manual: number; onSet: (v: number) => void }) {
  const st = useStore(s => s);
  const m = miniState(st), d = MINI[m.move], today = todayStr();
  const conf = (move: MiniMove, target: number) => update(s => { s.settings.mini = { move, target: Math.max(1, Math.round(target)), since: today }; });
  const fromWorkout = m.today - manual;
  return (
    <Sheet onClose={onClose} title="🔥 Codzienne minimum">
      <div className="center display" style={{ fontSize: 40 }}>{m.today}{m.move === 'handstand' ? ' s' : ''}</div>
      <div className="center muted small">cel: {m.target} {d.unit}{fromWorkout > 0 ? ` · ${fromWorkout} z dzisiejszego treningu` : ''} · {m.streak} {dni(m.streak)} z rzędu</div>
      {m.raiseTo && <div className="card tight mt12"><div className="small">Cały tydzień z pełnym celem. Dokładasz?</div><button className="btn or block mt8" onClick={() => { conf(m.move, m.raiseTo!); toast(`Nowy cel: ${m.raiseTo} ${d.unit} dziennie`); }}>Podnieś cel do {m.raiseTo}</button></div>}
      <p className="small muted">Rozłóż to na kilka małych serii w ciągu dnia i nie rób do upadku, żeby nie zabrać siły z siłowni. Jedno powtórzenie wystarczy, by dzień się liczył. Nie daje XP ani rekordów. {howTo(d.how)}</p>
      <label className="f">Dodane dziś ręcznie</label>
      <NumInput value={manual || undefined} onChange={v => onSet(v || 0)} placeholder="0" inputMode="numeric" />
      <label className="f">Ćwiczenie</label>
      <div className="pills">{(Object.keys(MINI) as MiniMove[]).map(k => <button key={k} className={'pill' + (k === m.move ? ' on' : '')} onClick={() => { if (k !== m.move) conf(k, MINI[k].target); }}>{MINI[k].icon} {MINI[k].name}</button>)}</div>
      <label className="f">Cel dzienny</label>
      <div className="row">
        <button className="btn" onClick={() => conf(m.move, m.target - d.raise)}>−{d.raise}</button>
        <div className="grow center display" style={{ fontSize: 22 }}>{m.target}</div>
        <button className="btn" onClick={() => conf(m.move, m.target + d.raise)}>+{d.raise}</button>
      </div>
      <button className="btn ghost block mt12 muted" onClick={() => { update(s => { s.settings.mini = { ...miniCfg(s), off: true }; }); toast('Ukryte. Włączysz w Profilu, w zadaniach dnia.'); onClose(); }}>Ukryj codzienne minimum</button>
    </Sheet>
  );
}
