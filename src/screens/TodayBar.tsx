import { useState } from 'react';
import { useStore, update } from '../store';
import type { Plan } from '../types';
import { barEntries, isMainPlan, isPinned, moveItem, pinDays, planGroups, setDaily, setLock, unpin } from '../logic/bar';
import { I, Sheet, toast } from '../ui/common';
import PlanEditor, { emptyPlan } from './PlanEditor';

/** Układanie paska „Trening na dziś”: kolejność, blokada, zadanie dnia i dodawanie kolejnych treningów. */
export default function TodayBar({ onClose }: { onClose: () => void }) {
  const st = useStore(s => s);
  const [edit, setEdit] = useState<Plan | null>(null);
  const list = barEntries(st);
  const others = st.plans.filter(p => !isMainPlan(st, p.id));
  const own = others.filter(p => !p.preset);

  const planRow = (p: Plan) => (
    <div key={p.id} className="card tight">
      <b className="small">{p.name}</b>
      <div className="row wrap mt8">
        {p.days.filter(d => d.exercises.length).map(d => {
          const on = isPinned(st, p.id, d.id);
          return <button key={d.id} className={'pill' + (on ? ' on' : '')} aria-pressed={on} onClick={() => {
            if (on && list.some(x => x.p === p.id && x.d === d.id && x.lock)) { toast('🔒 Ten trening jest zablokowany. Najpierw go odblokuj.'); return; }
            update(s => on ? unpin(s, p.id, d.id) : pinDays(s, p.id, [d.id]));
          }}>{on ? '✓' : '+'} {d.name}</button>;
        })}
      </div>
    </div>
  );

  // Edytor zamiast tego arkusza, nie na nim: po zapisie wraca się do ułożonej listy.
  if (edit) return <PlanEditor plan={edit} onClose={() => setEdit(null)} />;
  return (
    <Sheet onClose={onClose} title="Treningi na Dziś">
      <p className="small muted">🔒 Zablokowane stoją zawsze na początku i nic ich nie ruszy. Żeby zmienić ich kolejność, najpierw dotknij kłódki.</p>
      {list.map((x, i) => (
        <div key={x.p + x.d} className="card tight bar-row">
          <div className="row">
            <button className="iconbtn" aria-pressed={!!x.lock} aria-label={(x.lock ? 'Odblokuj: ' : 'Zablokuj: ') + x.label} onClick={() => update(s => setLock(s, x.p, x.d, !x.lock))}>{x.lock ? '🔒' : '🔓'}</button>
            <div className="grow"><div className="small" style={{ fontWeight: 800 }}>{x.main === 'home' && '🏠 '}{x.day.name}</div><div className="tiny muted">{x.plan.name === x.day.name ? 'Własny trening' : x.plan.name}</div></div>
            {!x.lock && <>
              <button className="iconbtn" disabled={!i || !!list[i - 1].lock} onClick={() => update(s => moveItem(s, x.p, x.d, -1))} aria-label={'Wcześniej: ' + x.label}>{I.up}</button>
              <button className="iconbtn" disabled={i === list.length - 1} onClick={() => update(s => moveItem(s, x.p, x.d, 1))} aria-label={'Później: ' + x.label}>{I.down}</button>
              {!x.main && <button className="iconbtn" onClick={() => { update(s => unpin(s, x.p, x.d)); toast('Zdjęto z Dziś. Plan dalej jest w Planach.'); }} aria-label={'Zdejmij z Dziś: ' + x.label}>{I.x}</button>}
            </>}
          </div>
          {!x.main && <button className={'pill mt8' + (x.daily ? ' on' : '')} aria-pressed={!!x.daily} onClick={() => update(s => setDaily(s, x.p, x.d, !x.daily))}>{x.daily ? '✓ W zadaniach dnia' : '+ Do zadań dnia'}</button>}
        </div>
      ))}
      <div className="sec-title">Dodaj kolejne</div>
      <button className="btn or block mb8" onClick={() => setEdit(emptyPlan())}>+ Ułóż własny trening</button>
      {own.map(planRow)}
      {planGroups(others.filter(p => p.preset)).map(g => <details key={g.name} className="plan-group"><summary><b>{g.name}</b><span className="muted small">{g.list.length}</span></summary>{g.list.map(planRow)}</details>)}
    </Sheet>
  );
}
