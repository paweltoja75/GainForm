import { useState } from 'react';
import { useStore, update, uid, getExercise } from '../store';
import type { Plan } from '../types';
import { estimateMinutes } from '../logic/training';
import { EXERCISES } from '../data/exercises';
import { barEntries, isMainPlan, lockedOut, pinDays, planGroups, setMain } from '../logic/bar';
import { startPlanDay } from '../logic/ops';
import { haptic } from '../native';
import { I, Sheet, toast } from '../ui/common';
import Picker from './Picker';
import PlanEditor, { emptyPlan } from './PlanEditor';
import TodayBar from './TodayBar';
import { adaptToHome } from '../logic/home';
import { IdeasSheet } from './Ideas';
import LaddersSheet from './Ladders';
import { smartDay } from '../logic/ladders';
import { ExerciseHistory } from './Progress';

/** Plany, które już są domowe albo oszczędzają bolące miejsce. Podmiana ćwiczeń (np. suwnicy na przysiad z plecakiem) popsułaby ich sens. */
const NO_HOME_VERSION = /^preset_(home|pain|easy|bands|bar_only)/;

export default function Plans() {
  const plans = useStore(s => s.plans);
  const activeId = useStore(s => s.activePlanId);
  const homeId = useStore(s => s.settings.homePlanId);
  const [edit, setEdit] = useState<Plan | null>(null);
  const [ideas, setIdeas] = useState(false);
  const [ladders, setLadders] = useState(false);
  const all = useStore(s => s);
  const [browse, setBrowse] = useState(false);
  const [hist, setHist] = useState<string | null>(null);
  const [slot, setSlot] = useState<null | 'gym' | 'home'>(null);
  const gym = plans.find(p => p.id === activeId), homeP = homeId && homeId !== activeId ? plans.find(p => p.id === homeId) : undefined;
  const [bar, setBar] = useState(false);
  const [ask, setAsk] = useState<null | { slot: 'gym' | 'home'; plan: Plan; old: Plan }>(null);
  const extra = barEntries(all).filter(x => !x.main);
  const applyMain = (where: 'gym' | 'home', p: Plan | undefined, keep = false) => {
    update(s => setMain(s, where, p?.id, keep));
    toast(where === 'gym' ? '🏋️ Siłownia: ' + p?.name : p ? '🏠 Dom: ' + p.name : 'Bez planu domowego');
    setAsk(null); setSlot(null);
  };
  // Zablokowane treningi nie znikają z paska bez pytania.
  const chooseMain = (where: 'gym' | 'home', p: Plan) => {
    const old = lockedOut(all, where, p.id);
    if (old) { setSlot(null); setAsk({ slot: where, plan: p, old }); } else applyMain(where, p);
  };
  const busy = useStore(s => !!s.activeWorkoutId);
  const inUse = (p: Plan) => p.id === activeId || p.id === homeId;
  // Programy, których używasz, są na górze razem z własnymi. Reszta jest zwinięta w grupach.
  const own = plans.filter(p => !p.preset || inUse(p)).sort((a, b) => Number(inUse(b)) - Number(inUse(a)));
  const presets = plans.filter(p => p.preset && !inUse(p));
  const groups = planGroups(presets);

  const newPlan = () => setEdit(emptyPlan());
  const copy = (p: Plan) => setEdit({ ...structuredClone(p), id: 'plan_' + uid(), name: p.name + ' (moja wersja)', preset: false, days: p.days.map(d => { const { notes: _, ...x } = smartDay({ ...all, settings: { ...all.settings, homeMode: 'sets' } }, d); return structuredClone(x); }) });

  const slotRow = (p: Plan) => {
    const on = p.id === (slot === 'gym' ? activeId : homeId);
    return <button key={p.id} className="li" style={{ width: '100%', textAlign: 'left', ...(on ? { borderColor: 'var(--or)' } : {}) }} onClick={() => chooseMain(slot!, p)}><div className="grow"><div className="t">{p.name}{on ? ' ✓' : ''}</div><div className="s">{p.days.map(d => d.name).join(' · ')}</div></div></button>;
  };

  const card = (p: Plan) => (
    <div key={p.id} className="card" style={p.id === activeId ? { borderColor: 'var(--or)' } : undefined}>
      <div className="between">
        <div className="grow"><div className="h3 display">{p.name}</div><div className="muted small">{p.days.length} {p.days.length === 1 ? 'dzień' : 'dni'} · {p.days.map(d => d.name).join(' · ')}</div></div>
        {p.id === activeId && <span className="chip or">🏋️ GŁÓWNY · SIŁOWNIA</span>}
        {p.id === homeId && p.id !== activeId && <span className="chip or">🏠 GŁÓWNY · DOM</span>}
      </div>
      {p.description && <p className="small muted">{p.description}</p>}
      <div className="row mt8 wrap">
        {p.id !== activeId && <button className="btn or" onClick={() => chooseMain('gym', p)}>🏋️ Główny siłownia</button>}
        {p.id !== activeId && (p.id === homeId
          ? <button className="btn" onClick={() => applyMain('home', undefined)}>🏠 Zdejmij z Dziś</button>
          : <button className="btn" onClick={() => chooseMain('home', p)}>🏠 Główny dom</button>)}
        {!NO_HOME_VERSION.test(p.id) && !p.name.endsWith(' (dom)') && <button className="btn" onClick={() => {
          const { plan, swapped } = adaptToHome(p, 'plan_' + uid());
          update(s => { s.plans.push(plan); });
          chooseMain('home', plan);
          toast(`🏠 Utworzono „${plan.name}”: ${swapped} ćwiczeń podmienionych na domowe. Możesz go edytować.`, 5000);
        }}>🏠 Dopasuj do domu</button>}
        {!isMainPlan(all, p.id) && (extra.some(x => x.p === p.id)
          ? <button className="btn" onClick={() => setBar(true)}>📌 Na Dziś: {extra.filter(x => x.p === p.id).length}</button>
          : <button className="btn" onClick={() => { update(s => pinDays(s, p.id, p.days.filter(d => d.exercises.length).map(d => d.id))); toast('📌 Przypięto na ekranie Dziś: ' + p.name); }}>📌 Przypnij na Dziś</button>)}
        {p.preset ? <button className="btn" onClick={() => copy(p)}>Kopiuj i edytuj</button> : <button className="btn" onClick={() => setEdit(structuredClone(p))}>Edytuj</button>}
        <details style={{ flexBasis: '100%' }}><summary className="small muted" style={{ padding: '10px 4px' }}>Ćwiczenia i start</summary>
          {p.days.map(d => smartDay(all, d)).map(d => <div key={d.id} className="mt8"><b className="small">{d.name}</b> <span className="muted tiny">~{estimateMinutes(d.exercises)} min</span>
            {d.exercises.map((e, i) => <div key={i} className="between small tap-row" style={{ padding: '5px 0' }} onClick={() => setHist(e.exerciseId)}><span>{getExercise(e.exerciseId).name}{e.priority === 'opt' && <span className="badge-mini">opc.</span>}</span><span className="muted">{e.sets}×{e.repMin === e.repMax ? e.repMin : e.repMin + '–' + e.repMax}{getExercise(e.exerciseId).kind === 'time' ? ' s' : ''}</span></div>)}
            {d.exercises.length > 0 && <button className="btn block small mt8" disabled={busy} onClick={() => { startPlanDay(p.id, d); haptic('medium'); }}>▶ Zrób teraz: {d.name}</button>}
          </div>)}
        </details>
      </div>
    </div>
  );

  return (
    <>
      <div className="topbar"><h1 className="h2 display">Plany</h1><button className="btn or ml-auto" onClick={newPlan}>+ Nowy plan</button></div>
      <div className="sec-title" style={{ marginTop: 6 }}>Na ekranie Dziś</div>
      <div className="card tight">
        <div className="between tap-row" style={{ padding: '6px 0' }} onClick={() => setSlot('gym')}><span>🏋️ <b>Główny · siłownia</b><div className="small muted">{gym ? gym.name + ' · ' + gym.days.map(d => d.name).join(', ') : 'nie wybrano'}</div></span><span className="chip">Zmień</span></div>
        <div className="between tap-row" style={{ padding: '6px 0', borderTop: '1px solid var(--line)' }} onClick={() => setSlot('home')}><span>🏠 <b>Główny · dom</b><div className="small muted">{homeP ? homeP.name + ' · ' + homeP.days.map(d => d.name).join(', ') : 'brak · dotknij, żeby dodać'}</div></span><span className="chip">{homeP ? 'Zmień' : '+ Dodaj'}</span></div>
        <div className="between tap-row" style={{ padding: '6px 0', borderTop: '1px solid var(--line)' }} onClick={() => setBar(true)}><span>📌 <b>Dodatkowe</b><div className="small muted">{extra.length ? extra.map(x => x.label).join(', ') : 'brak · dodaj ile chcesz, głównych to nie rusza'}</div></span><span className="chip">{extra.length ? 'Ułóż' : '+ Dodaj'}</span></div>
        <div className="tiny muted mt8">Na ekranie Dziś wybierasz wtedy dzień z obu planów, np. Trening A, Trening B, 🏠 Dom A, 🏠 Dom B. ★ to podpowiedź, który dzień teraz. „🏠 Dopasuj do domu” przy planie robi jego domową wersję pod Twój sprzęt.</div>
      </div>
      {slot && <Sheet onClose={() => setSlot(null)} title={slot === 'gym' ? '🏋️ Główny plan · siłownia' : '🏠 Główny plan · dom'}>
        {own.filter(p => slot === 'gym' || p.id !== activeId).map(slotRow)}
        {groups.map(g => <details key={g.name} className="plan-group"><summary><b>{g.name}</b><span className="muted small">{g.list.length}</span></summary>{g.list.map(slotRow)}</details>)}
        {slot === 'home' && homeP && <button className="btn block mt8" onClick={() => applyMain('home', undefined)}>Bez planu domowego</button>}
      </Sheet>}
      <button className="btn block" onClick={() => setIdeas(true)}>💡 Pomysły treningowe: nogi, góra, core, chwyt</button>
      <button className="btn block mt8" onClick={() => setLadders(true)}>🪜 Ścieżki kalisteniki: pompki, muscle up, stanie na rękach</button>
      {ladders && <LaddersSheet onClose={() => setLadders(false)} />}
      {ideas && <IdeasSheet onClose={() => setIdeas(false)} />}
      <div className="sec-title">Twoje plany</div>
      {own.length ? own.map(card) : <div className="card muted small">Nie masz jeszcze własnego planu. Stwórz go od zera albo skopiuj gotowy i zmień pod siebie.</div>}
      <div className="sec-title">Gotowe programy</div>
      <div className="small muted mb8">Każdy dzień możesz zrobić jednorazowo („Zrób teraz”) bez zmiany swojego planu. Program możesz też skopiować i zmienić po swojemu.</div>
      {groups.map(g => <details key={g.name} className="plan-group"><summary><b>{g.name}</b><span className="muted small">{g.list.length}</span></summary>{g.note && <div className="card tight small">{g.note}</div>}{g.list.map(card)}</details>)}
      <div className="sec-title">Baza ćwiczeń</div>
      <button className="btn block" onClick={() => setBrowse(true)}>{I.search} Przeglądaj {EXERCISES.length} ćwiczeń i swoje wyniki</button>
      {edit && <PlanEditor plan={edit} onClose={() => setEdit(null)} onMain={p => chooseMain('gym', p)} />}
      {bar && <TodayBar onClose={() => setBar(false)} />}
      {ask && <Sheet onClose={() => setAsk(null)} title="🔒 Zablokowane treningi">
        <p className="small">„{ask.plan.name}” będzie głównym planem ({ask.slot === 'gym' ? 'siłownia' : 'dom'}). Co zrobić z treningami {ask.old.days.map(d => d.name).join(', ')}, które są zablokowane na ekranie Dziś?</p>
        <button className="btn or block mt12" onClick={() => applyMain(ask.slot, ask.plan, true)}>Zostaw je na swoich miejscach</button>
        <button className="btn block mt8" onClick={() => applyMain(ask.slot, ask.plan)}>Zamień na nowy plan</button>
      </Sheet>}
      {browse && <Picker title="Baza ćwiczeń" onClose={() => setBrowse(false)} onPick={ids => { setBrowse(false); setHist(ids[0]); }} />}
      {hist && <ExerciseHistory id={hist} onClose={() => setHist(null)} />}
    </>
  );
}
