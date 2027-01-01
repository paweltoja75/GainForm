import { useMemo, useState } from 'react';
import { update, useStore } from '../store';
import { MUSCLE_LABEL } from '../data/exercises';
import { computeGame } from '../logic/game';
import { PARTS, bodyForm, bodySize, growth, hoursToReady, restState, trainedRecently, type Part, type PartGrowth } from '../logic/physique';
import { recoveryMap, weeklySetsPerMuscle } from '../logic/training';
import Body3D, { type BodyData, type BodyMode } from '../ui/Body3D';
import type { PoseId } from '../body3d/poses';
import { haptic } from '../native';

/** Wszystko, co postać pokazuje: rozmiar partii, regeneracja i serie z tego tygodnia. */
export function useBody() {
  const st = useStore(s => s);
  return useMemo(() => {
    const g = growth(st), level = computeGame(st).level, size = bodySize(g, level);
    const data: BodyData = { size, rest: recoveryMap(st), week: weeklySetsPerMuscle(st), recent: trainedRecently(st) };
    return { st, g, level, data, form: bodyForm(size), sex: st.profile.sex, themeKey: st.settings.theme, fibres: st.settings.bodyFibres };
  }, [st]);
}
const label = (p: Part) => MUSCLE_LABEL[p];
const names = (ps: Part[]) => ps.map(p => label(p).toLowerCase()).join(', ');
const REST = { ready: ['var(--green)', 'gotowa'], mid: ['#e0b000', 'regeneruje się'], tired: ['var(--red)', 'odpoczywa'] } as const;

/** Miniaturka w Profilu. */
export function BodyCard({ onOpen, paused }: { onOpen: () => void; paused?: boolean }) {
  const { data, form, g, sex, themeKey, fibres } = useBody();
  const best = PARTS.slice().sort((a, b) => g[b].lv - g[a].lv)[0], tired = PARTS.filter(p => restState(data.rest[p]) !== 'ready');
  return (
    <div className="card body-card" onClick={onOpen} role="button" aria-label="Twoja postać">
      <div className="body-mini">{!paused && <Body3D sex={sex} mode={PARTS.some(p => data.recent[p]) ? 'rest' : 'form'} data={data} themeKey={themeKey} fibres={fibres} label={'Twoja postać: ' + form.name} />}</div>
      <div className="grow">
        <div className="mono tiny or">TWOJA POSTAĆ</div>
        <div className="display h2">{form.name}</div>
        <div className="tiny muted">{form.line}</div>
        <div className="body-bar mt8"><i style={{ width: Math.round(form.toNext * 100) + '%' }} /></div>
        {form.next && <div className="tiny muted" style={{ marginTop: 4 }}>następna forma: {form.next}</div>}
        <div className="small mt8">Najmocniejsza partia: <b>{label(best)} LV {g[best].lv}</b></div>
        <div className="small" style={{ marginTop: 3 }}>{tired.length ? <>Odpoczywa: <b>{names(tired.slice(0, 3))}{tired.length > 3 ? ` +${tired.length - 3}` : ''}</b></> : 'Wszystkie partie wypoczęte.'}</div>
        <span className="chip or mt8">Zobacz z bliska ›</span>
      </div>
    </div>
  );
}

/** Mapa mięśni w Progresie: ta sama postać, pomalowana regeneracją, obraca się powoli. */
export function BodyMap({ onOpen, paused }: { onOpen: () => void; paused?: boolean }) {
  const { data, sex, themeKey, fibres } = useBody();
  return <div className="body-map" onClick={onOpen} role="button" aria-label="Mapa mięśni">
    {!paused && <Body3D sex={sex} mode="rest" data={data} themeKey={themeKey} fibres={fibres} turn label="Mapa regeneracji mięśni" />}
    <div className="body-legend"><span><i style={{ background: 'var(--green)' }} />gotowe</span><span><i style={{ background: '#e0b000' }} />regenerują się</span><span><i style={{ background: 'var(--red)' }} />odpoczywają</span><span><i style={{ background: '#4a4a52' }} />nieruszane</span></div>
  </div>;
}

const POSE: [PoseId | undefined, string][] = [[undefined, 'Pokaz'], ['stand', 'Luz'], ['biceps', 'Biceps'], ['back', 'Plecy'], ['lats', 'Szerokość'], ['side', 'Klatka bokiem'], ['most', 'Najmocniejsza'], ['abs', 'Brzuch']];
const MODES: [BodyMode, string][] = [['form', 'Forma'], ['rest', 'Regeneracja'], ['week', 'Ten tydzień']];
type When = 'start' | 'now' | 'max';

const serie = (n: number) => n === 1 ? 'seria' : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? 'serie' : 'serii';
function PartInfo({ x, rest, week, ready, onEx }: { x: PartGrowth; rest: number; week: string; ready: string; onEx?: () => void }) {
  return <>
    <div className="between"><b className="display h3">{label(x.part)}</b><span className="or display">LV {x.lv}</span></div>
    <div className="stats3 mt8"><div><b>{Math.round(x.sets).toLocaleString('pl-PL')}</b><small>serii w karierze</small></div><div><b>{week}</b><small>w tym tygodniu</small></div><div><b>{rest}%</b><small>regeneracja</small></div></div>
    <div className="mt8">{x.left ? <>Do LV {x.lv + 1}: jeszcze <b>{x.left} {serie(x.left)}</b>. </> : 'Najwyższy poziom. '}{ready === 'gotowa' ? 'Wypoczęta, możesz ją ćwiczyć.' : <>Będzie gotowa <b>{ready}</b>.</>}</div>
    {onEx && <button className="btn block small mt8" onClick={onEx}>Ćwiczenia na tę partię</button>}
  </>;
}

export default function Physique({ onClose, initial = 'form', onMuscle }: { onClose: () => void; initial?: BodyMode; onMuscle?: (p: Part) => void }) {
  const { st, g, level, data, form, sex, themeKey, fibres } = useBody();
  const [mode, setMode] = useState<BodyMode>(initial);
  const [pose, setPose] = useState<PoseId | undefined>();
  const [pick, setPick] = useState<Part | undefined>();
  const [when, setWhen] = useState<When>('now');
  const ready = useMemo(() => hoursToReady(st), [st]);
  const shown = useMemo<BodyData>(() => when === 'now' ? data : { ...data, size: Object.fromEntries(PARTS.map(p => [p, when === 'max' ? 1 : 0])) as Record<Part, number> }, [data, when]);
  const go = PARTS.filter(p => restState(data.rest[p]) === 'ready').sort((a, b) => (data.week[a] || 0) - (data.week[b] || 0)).filter(p => (data.week[p] || 0) < 10);
  const wait = PARTS.filter(p => restState(data.rest[p]) !== 'ready').sort((a, b) => data.rest[a] - data.rest[b]);
  const order = PARTS.slice().sort((a, b) => mode === 'rest' ? data.rest[a] - data.rest[b] : mode === 'week' ? (data.week[b] || 0) - (data.week[a] || 0) : g[b].sets - g[a].sets);
  const choose = (p?: Part) => { haptic('light'); setPick(p === pick ? undefined : p); setPose(undefined); if (p && p !== pick) document.querySelector('.full.body-full')?.scrollTo({ top: 0, behavior: 'smooth' }); };
  const inTime = (h: number) => h <= 0 ? 'gotowa' : h < 24 ? `za ok. ${h} h` : `za ok. ${Math.round(h / 24 * 2) / 2 === 1 ? '1 dzień' : String(Math.round(h / 24 * 2) / 2).replace('.', ',') + ' dnia'}`;
  const setsN = (p: Part) => String(Math.round((data.week[p] || 0) * 2) / 2).replace('.', ',');

  return (
    <div className="full body-full">
      <div className="full-head"><button className="btn" onClick={onClose} aria-label="Wróć">‹</button><h2 className="display h3">Twoja postać</h2><span className="chip or ml-auto">LV {level}</span></div>
      <div className="full-body">
        <div className="body-stage">
          <div className="body-name display">{when === 'now' ? form.name : when === 'start' ? 'Punkt startu' : 'Szczyt formy'}</div>
          <Body3D sex={sex} mode={when === 'now' ? mode : 'form'} data={shown} pose={pose} pick={pick} themeKey={themeKey} fibres={fibres} drag label={'Twoja postać: ' + form.name}
            onTap={() => { if (pick) { choose(undefined); return; } haptic('medium'); const o = POSE.filter(x => x[0]).map(x => x[0]!); setPose(o[(o.indexOf(pose || 'stand') + 1) % o.length]); }} />
          <div className="body-hint tiny">Obracaj palcem w bok. Dotknij, żeby zmienić pozę.</div>
          <div className="body-when">{([['start', 'Start'], ['now', 'Teraz'], ['max', 'Maks']] as [When, string][]).map(([k, t]) => <button key={k} className={'pill' + (when === k ? ' on' : '')} onClick={() => { haptic('light'); setWhen(k); setPick(undefined); }}>{t}</button>)}</div>
          {pick && <button className="chip body-back" onClick={() => choose(undefined)}>✕ {label(pick)}</button>}
        </div>
        <div className="pills mt8">{POSE.map(([id, t]) => <button key={t} className={'pill' + (!pick && pose === id ? ' on' : '')} onClick={() => { haptic('light'); setPick(undefined); setPose(id); }}>{t}</button>)}</div>

        <div className="seg3 mt12">{MODES.map(([k, t]) => <button key={k} className={'pill' + (mode === k ? ' on' : '')} onClick={() => { setMode(k); setWhen('now'); }}>{t}</button>)}</div>
        <div className="card small mt8">
          {pick ? <PartInfo x={g[pick]} rest={data.rest[pick]} week={setsN(pick)} ready={inTime(ready[pick])} onEx={onMuscle && (() => onMuscle(pick))} /> : mode === 'form' ? <><b>{form.line}</b> Każda seria robocza buduje partię, którą ćwiczysz, i w połowie partie pomocnicze. Im więcej pracy, tym większy mięsień. W pozach świeci ten, który pracuje najmocniej.{form.next && <> Do formy <b>{form.next}</b> masz już {Math.round(form.toNext * 100)}% drogi.</>}</>
            : mode === 'rest' ? <>Świecą partie z ostatnich 7 dni: czerwona odpoczywa, żółta dochodzi do siebie, zielona jest gotowa. {wait.length ? <>Daj odpocząć: <b>{names(wait)}</b>.</> : 'Wszystko wypoczęte, możesz ćwiczyć, co chcesz.'}{go.length > 0 && <> Gotowe i mało ruszane w tym tygodniu: <b>{names(go.slice(0, 4))}</b>.</>}</>
            : <>Mięsień napełnia się z każdą serią, a przy 10 jest pełny i zielony. Ciemne jeszcze czekają.{go.length > 0 && <> Do nadrobienia i wypoczęte: <b>{names(go.slice(0, 4))}</b>.</>}</>}
        </div>

        {order.map(p => {
          const x = g[p], r = data.rest[p], s = restState(r), w = data.week[p] || 0, on = pick === p;
          const bar = mode === 'form' ? x.progress : mode === 'rest' ? r / 100 : Math.min(1, w / 10);
          const col = mode === 'form' ? 'var(--or)' : mode === 'rest' ? REST[s][0] : w >= 10 ? 'var(--green)' : 'var(--or)';
          return (
            <div key={p} className={'body-part' + (on ? ' on' : '')} onClick={() => choose(p)}>
              <div className="between"><b>{label(p)}</b><span className="small" style={mode === 'rest' ? { color: col, fontWeight: 800 } : undefined}>{mode === 'form' ? <><span className="muted">LV</span> <b className="display">{x.lv}</b></> : mode === 'rest' ? `${r}% · ${REST[s][1]}` : `${setsN(p)} serii`}</span></div>
              <div className="body-bar"><i style={{ width: Math.round(bar * 100) + '%', background: col }} /></div>
            </div>);
        })}
        <div className="between mt12"><b className="small">Wygląd mięśni</b><div className="row" style={{ gap: 6 }}>{([[false, 'Neon'], [true, 'Włókna']] as [boolean, string][]).map(([v, t]) => <button key={t} className={'pill' + (!!fibres === v ? ' on' : '')} onClick={() => { haptic('light'); update(s => { s.settings.bodyFibres = v; }); }}>{t}</button>)}</div></div>
        <p className="tiny muted mt12">Postać to zabawa z Twoich treningów, nie pomiar ciała. Mięśnie nie maleją po przerwie. Regeneracja jest szacowana z liczby serii i czasu od treningu.</p>
      </div>
    </div>
  );
}
