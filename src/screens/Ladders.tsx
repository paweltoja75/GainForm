import { useState } from 'react';
import { useStore, update, getExercise } from '../store';
import { LADDERS, type Ladder } from '../data/ladders';
import { howTo } from '../data/exerciseHow';
import { ladderState, stepLabel, unlockedBy } from '../logic/ladders';
import { Sheet, toast } from '../ui/common';
import { ExThumb } from '../ui/Stickman';
import { haptic } from '../native';

/** Ścieżki kalisteniki: co zaliczone, co teraz i co się odblokuje. */
export default function LaddersSheet({ onClose }: { onClose: () => void }) {
  const st = useStore(s => s);
  const [open, setOpen] = useState<string | null>(null);
  const choose = (l: Ladder, ex: string) => {
    update(s => { (s.settings.steps ||= {})[l.id] = { ex, at: Date.now() }; });
    haptic('light'); setOpen(null); toast(`${l.icon} Teraz ćwiczysz: ${getExercise(ex).name}`);
  };
  return (
    <Sheet onClose={onClose} title="🪜 Ścieżki kalisteniki">
      <p className="small muted" style={{ marginTop: 0 }}>Zrób cel kroku we wszystkich seriach na jednym treningu, a odblokujesz trudniejsze ćwiczenie. Liczą się też serie z siłowni. Dom A i Dom B same biorą Twój obecny krok.</p>
      {LADDERS.map(l => {
        const s = ladderState(st, l), now = l.steps[s.cur], nowEx = getExercise(now.id);
        return (
          <details key={l.id} className="card tight ladder">
            <summary>
              <div className="row"><span style={{ fontSize: 22 }}>{l.icon}</span>
                <div className="grow"><b>{l.name}</b><div className="small muted">{s.done ? 'Cała ścieżka zaliczona 👑' : `${nowEx.name} · ${stepLabel(st, now)}`}</div></div>
                <span className="muted small">{s.done ? l.steps.length : s.cur}/{l.steps.length}</span></div>
              <div className="ladder-bar">{l.steps.map((x, i) => <i key={x.id} className={s.done || i < s.cur ? 'ok' : i === s.cur ? 'cur' : ''} />)}</div>
            </summary>
            <div className="tiny muted mt8">Cel ścieżki: {l.goal}</div>
            {l.steps.map((x, i) => {
              const ex = getExercise(x.id), key = l.id + x.id, cur = !s.done && i === s.cur, ok = s.done || i < s.cur;
              return (
                <div key={x.id} className={'ladder-step' + (cur ? ' cur' : '')}>
                  <button className="row" onClick={() => setOpen(open === key ? null : key)} aria-expanded={open === key}>
                    <ExThumb ex={ex} size={36} />
                    <span className="grow"><b>{ex.name}</b><small>{stepLabel(st, x)}{x.out ? ' · tylko mocny drążek: siłownia, park' : ''}</small></span>
                    <span>{ok ? '✓' : cur ? '▶' : '🔒'}</span>
                  </button>
                  {open === key && <div className="small" style={{ padding: '0 0 10px' }}>
                    {howTo(x.id)}
                    {!cur && <button className="btn block mt8" onClick={() => choose(l, x.id)}>{ok ? 'Wróć do tego kroku' : 'Umiem już wcześniejsze, zacznij stąd'}</button>}
                  </div>}
                </div>
              );
            })}
          </details>
        );
      })}
      <div className="tiny muted">Cele kroków to rozsądne progi, nie egzamin. Gdy ćwiczenie jest za trudne albo coś boli, wróć o krok. Przed staniem na rękach rozgrzej nadgarstki.</div>
    </Sheet>
  );
}

/** Podsumowanie treningu: zaliczone kroki. */
export function Unlocked({ workoutId }: { workoutId: string }) {
  const st = useStore(s => s);
  const list = unlockedBy(st, workoutId);
  if (!list.length) return null;
  return <>
    <div className="sec-title">🔓 Odblokowane</div>
    {list.map(u => <div key={u.ladder.id} className="li" style={{ borderColor: 'var(--or)' }}><ExThumb ex={getExercise((u.next || u.passed).id)} />
      <div className="grow"><div className="t">{u.next ? getExercise(u.next.id).name : `${u.ladder.name}: cała ścieżka zaliczona 👑`}</div>
        <div className="s">Zaliczone: {getExercise(u.passed.id).name}, {stepLabel(st, u.passed)}</div></div></div>)}
  </>;
}
