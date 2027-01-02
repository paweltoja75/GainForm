import { useState } from 'react';
import { ExThumb } from '../ui/Move';
import { useStore, update, uid, getExercise } from '../store';
import type { Plan, PlanDay, PlanExercise } from '../types';
import { estimateMinutes } from '../logic/training';
import { pinDays } from '../logic/bar';
import { MUSCLE_LABEL, equipLabel, type Exercise } from '../data/exercises';
import { I, NumInput, Sheet, toast } from '../ui/common';
import Picker from './Picker';

/** Zakres na start: trudne umiejętności (np. planche, front lever, muscle up) dostają mniej powtórzeń i krótszy czas. */
function defaultRange(x: Exercise): { repMin: number; repMax: number } {
  const [repMin, repMax] = x.kind === 'time' ? (x.level === 3 ? [5, 15] : x.level === 2 ? [10, 30] : [30, 60])
    : x.level === 3 && x.kind === 'bodyweight' ? [2, 5] : x.compound ? [6, 10] : [10, 15];
  return { repMin, repMax };
}

export const emptyPlan = (): Plan => ({ id: 'plan_' + uid(), name: 'Mój plan', days: [{ id: 'D1', name: 'Dzień 1', exercises: [] }] });

/** onMain: pokaż też wybór „zrób głównym” i przekaż zapisany plan dalej. Zapis sam z siebie nigdy nie zmienia planu głównego. */
export default function PlanEditor({ plan: initial, onClose, onMain }: { plan: Plan; onClose: () => void; onMain?: (p: Plan) => void }) {
  const [p, setP] = useState<Plan>(initial);
  const [dayIdx, setDayIdx] = useState(0);
  const [picker, setPicker] = useState(false);
  const [after, setAfter] = useState<'pin' | 'main' | 'none'>('pin');
  const exists = useStore(s => s.plans.some(x => x.id === initial.id));
  const day = p.days[Math.min(dayIdx, p.days.length - 1)];
  const setDay = (fn: (d: PlanDay) => void) => setP(x => { const n = structuredClone(x); fn(n.days[Math.min(dayIdx, n.days.length - 1)]); return n; });
  const setEx = (i: number, patch: Partial<PlanExercise>) => setDay(d => { Object.assign(d.exercises[i], patch); });
  const move = (i: number, dir: number) => setDay(d => { const j = i + dir; if (j < 0 || j >= d.exercises.length) return; [d.exercises[i], d.exercises[j]] = [d.exercises[j], d.exercises[i]]; });

  const save = () => {
    if (!p.name.trim()) { toast('Nazwij plan'); return; }
    if (!p.days.some(d => d.exercises.length)) { toast('Dodaj przynajmniej jedno ćwiczenie'); return; }
    // Plan z jednym dniem bez własnej nazwy: na pasku i w historii ma być widać nazwę planu, nie „Dzień 1”.
    const n: Plan = { ...p, name: p.name.trim(), days: p.days.length === 1 && /^(Dzień \d+)?$/.test(p.days[0].name.trim()) ? [{ ...p.days[0], name: p.name.trim() }] : p.days };
    const pin = !exists && after === 'pin';
    update(s => {
      const i = s.plans.findIndex(x => x.id === n.id);
      if (i >= 0) s.plans[i] = n; else s.plans.push(n);
      if (pin) pinDays(s, n.id, n.days.filter(d => d.exercises.length).map(d => d.id));
    });
    toast(pin ? '📌 Zapisano. Trening jest na ekranie Dziś, za Twoimi głównymi.' : 'Zapisano plan');
    onClose();
    if (!exists && after === 'main') onMain?.(n);
  };
  const remove = () => {
    update(s => { s.plans = s.plans.filter(x => x.id !== p.id); if (s.activePlanId === p.id) s.activePlanId = s.plans[0]?.id || ''; });
    onClose();
  };

  return (
    <Sheet onClose={onClose} title={exists ? 'Edytuj plan' : 'Nowy plan'}>
      <label className="f">Nazwa planu</label>
      <input value={p.name} onChange={e => setP({ ...p, name: e.target.value })} />
      <label className="f">Dni treningowe (rotują się po kolei: A → B → A…)</label>
      <div className="pills">
        {p.days.map((d, i) => <button key={d.id} className={'pill' + (i === dayIdx ? ' on' : '')} onClick={() => setDayIdx(i)}>{d.name}</button>)}
        <button className="pill" onClick={() => { setP({ ...p, days: [...p.days, { id: 'D' + uid(), name: 'Dzień ' + (p.days.length + 1), exercises: [] }] }); setDayIdx(p.days.length); }}>+ Dzień</button>
      </div>
      {day && <>
        <div className="row mt8">
          <input value={day.name} onChange={e => setDay(d => { d.name = e.target.value; })} />
          {p.days.length > 1 && <button className="iconbtn" onClick={() => { setP({ ...p, days: p.days.filter(d => d.id !== day.id) }); setDayIdx(0); }} aria-label="Usuń dzień">{I.trash}</button>}
        </div>
        <div className="muted small mt8">~{estimateMinutes(day.exercises)} min · obowiązkowe zostają zawsze, opcjonalne dochodzą przy 75 i 90 min.</div>
        {day.exercises.map((e, i) => {
          const x = getExercise(e.exerciseId);
          return (
            <div key={i} className="card tight mt8">
              <div className="row">
                <ExThumb ex={x} size={44} tap />
                <div className="grow"><div className="t small" style={{ fontWeight: 800 }}>{x.name}</div><div className="tiny muted">{MUSCLE_LABEL[x.muscle]} · {equipLabel(x)}</div></div>
                <button className="iconbtn" onClick={() => move(i, -1)} aria-label="W górę">{I.up}</button>
                <button className="iconbtn" onClick={() => move(i, 1)} aria-label="W dół">{I.down}</button>
                <button className="iconbtn" onClick={() => setDay(d => { d.exercises.splice(i, 1); })} aria-label="Usuń">{I.trash}</button>
              </div>
              <div className="row mt8">
                <div style={{ width: 62 }}><div className="tiny muted">serie</div><NumInput value={e.sets} onChange={v => setEx(i, { sets: Math.max(1, Math.round(v || 1)) })} inputMode="numeric" /></div>
                <div style={{ width: 62 }}><div className="tiny muted">{x.kind === 'time' ? 'od (s)' : 'powt. od'}</div><NumInput value={e.repMin} onChange={v => setEx(i, { repMin: Math.round(v || 1) })} inputMode="numeric" /></div>
                <div style={{ width: 62 }}><div className="tiny muted">do</div><NumInput value={e.repMax} onChange={v => setEx(i, { repMax: Math.round(v || 1) })} inputMode="numeric" /></div>
                <div style={{ width: 70 }}><div className="tiny muted">przerwa s</div><NumInput value={e.restSec} placeholder="120" onChange={v => setEx(i, { restSec: v ? Math.round(v) : undefined })} inputMode="numeric" /></div>
                <button className={'pill' + (e.priority === 'req' ? ' on' : '')} style={{ marginTop: 14 }} onClick={() => setEx(i, { priority: e.priority === 'req' ? 'opt' : 'req' })}>{e.priority === 'req' ? 'Obow.' : 'Opc.'}</button>
              </div>
            </div>
          );
        })}
        <button className="btn block mt8" onClick={() => setPicker(true)}>+ Dodaj ćwiczenia</button>
      </>}
      {!exists && <>
        <label className="f">Po zapisaniu</label>
        <div className="pills" role="group" aria-label="Po zapisaniu">
          <button className={'pill' + (after === 'pin' ? ' on' : '')} onClick={() => setAfter('pin')}>📌 Przypnij na Dziś</button>
          {onMain && <button className={'pill' + (after === 'main' ? ' on' : '')} onClick={() => setAfter('main')}>🏋️ Zrób głównym</button>}
          <button className={'pill' + (after === 'none' ? ' on' : '')} onClick={() => setAfter('none')}>Tylko zapisz</button>
        </div>
      </>}
      <button className="btn or block big mt16" onClick={save}>Zapisz plan</button>
      {exists && !p.preset && <button className="btn danger block mt8" onClick={remove}>Usuń plan (treningi zostają w historii)</button>}
      {picker && <Picker multi onClose={() => setPicker(false)} title="Dodaj do dnia" onPick={ids => {
        setDay(d => { ids.forEach(id => { const x = getExercise(id); d.exercises.push({ exerciseId: id, sets: 3, ...defaultRange(x), priority: 'req' }); }); });
        setPicker(false);
      }} />}
    </Sheet>
  );
}
