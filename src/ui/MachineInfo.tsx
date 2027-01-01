// Przeliczenie maszyny na wolny ciężar: w opisie ćwiczenia i w jego historii.
import type { Exercise } from '../data/exercises';
import { update, useStore } from '../store';
import { equivalentText, machineNote, sledKg, whoOf } from '../logic/machines';
import { fmt } from '../logic/training';
import { Stepper } from './common';

export default function MachineInfo({ ex, w }: { ex: Exercise; w?: number }) {
  const st = useStore(s => s);
  const who = whoOf(st), note = machineNote(ex, who), text = equivalentText(ex, w, who), sled = sledKg(ex, who);
  if (!note) return null;
  return <div className="mt8 mb8">
    {text && <div className="small"><b>⚖️ {fmt(w!)} kg tutaj to jak {text}</b></div>}
    <p className="small muted" style={{ margin: '4px 0 0' }}>{note}</p>
    {sled !== undefined && <div className="between mt8"><span className="small">Pusty wózek waży (kg)</span><div style={{ width: 150 }}>
      <Stepper value={st.settings.sleds?.[ex.id]} placeholder={fmt(sled)} step={5} onChange={v => update(s => { const m = { ...s.settings.sleds }; if (v === undefined) delete m[ex.id]; else m[ex.id] = Math.min(200, v); s.settings.sleds = m; })} />
    </div></div>}
  </div>;
}
