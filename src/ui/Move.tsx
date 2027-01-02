import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import type React from 'react';
import { EXERCISES, MUSCLE_LABEL, equipLabel, searchScore, type Exercise } from '../data/exercises';
import { howTo } from '../data/exerciseHow';
import { haptic } from '../native';
import { getState } from '../store';
import { I } from './common';
import type { BodyScene } from '../body3d/engine';

// Obrazek i ruch ćwiczenia. Miniaturki (public/cw) i animacja powstają z tych samych ruchów w src/motion, więc zawsze się zgadzają.

const ids = new Set(EXERCISES.map(e => e.id)), twin = new Map<string, string>();
/** Które ćwiczenie pokazać. Własne ćwiczenie użytkownika dostaje ruch najbardziej podobnego z bazy. */
export function moveId(ex: Exercise): string {
  if (ids.has(ex.id)) return ex.id;
  const key = [ex.name, ex.muscle, ex.equip].join('|'); let id = twin.get(key);
  if (!id) {
    const words = ex.name.split(/\s+/).filter(w => w.length > 3); let best = -1;
    for (const e of EXERCISES) {
      const n = (e.muscle === ex.muscle ? 4 : 0) + (e.equip === ex.equip ? 3 : 0) + (e.kind === ex.kind ? 1 : 0) + (e.level === 1 ? .5 : 0) + words.filter(w => searchScore(e, w) > 0).length * 2.5;
      if (n > best) { best = n; id = e.id; }
    }
    twin.set(key, id!);
  }
  return id!;
}
const src = (ex: Exercise) => `./cw/${moveId(ex)}.webp`;
/** Warianty tempa wyglądają tak samo jak zwykłe ćwiczenie, więc odróżnia je znaczek w rogu. */
const mark = (id: string) => /_pause/.test(id) ? '‖' : /_negative/.test(id) ? '↓' : /^lunge_reverse/.test(id) ? '←' : /^lunge_walk/.test(id) ? '→' : '';

// ---------- okienko z ruchem ----------
// Ruch gra tylko w treningu (Saz, 2.01.2027). Na listach, w planach i progresie okienko pokazuje duże, nieruchome zdjęcie.
type Shown = { ex: Exercise; live: boolean };
let shown: Shown | null = null;
const subs = new Set<() => void>(), set = (e: Shown | null) => { shown = e; subs.forEach(f => f()); };
export const openMove = (ex: Exercise, live = false) => set({ ex, live });

/** Przytrzymanie palcem otwiera okienko, a zwykłe dotknięcie działa jak dotąd. */
function useHold(ex: Exercise, tap?: boolean, live?: boolean) {
  const q = useRef<{ x: number; y: number; id: number } | null>(null);
  const stop = () => { if (q.current) clearTimeout(q.current.id); q.current = null; };
  useEffect(() => stop, []);
  return {
    onPointerDown: (e: React.PointerEvent) => {
      if (e.button) return; stop();
      q.current = { x: e.clientX, y: e.clientY, id: window.setTimeout(() => {
        q.current = null; haptic('light'); openMove(ex, live);
        // Puszczenie palca po przytrzymaniu to nie wybór ćwiczenia ani zamknięcie okienka.
        const eat = (c: Event) => { c.stopPropagation(); c.preventDefault(); };
        const end = () => { setTimeout(() => window.removeEventListener('click', eat, true), 60); window.removeEventListener('pointerup', end, true); window.removeEventListener('pointercancel', end, true); };
        window.addEventListener('click', eat, true); window.addEventListener('pointerup', end, true); window.addEventListener('pointercancel', end, true);
      }, 380) };
    },
    onPointerMove: (e: React.PointerEvent) => { const p = q.current; if (p && Math.hypot(e.clientX - p.x, e.clientY - p.y) > 9) stop(); },
    onPointerUp: stop, onPointerCancel: stop, onPointerLeave: stop,
    onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
    ...(tap ? { onClick: (e: React.MouseEvent) => { e.stopPropagation(); openMove(ex, live); } } : {})
  };
}

/** Miniaturka ćwiczenia. tap = okienko otwiera także zwykłe dotknięcie (tam, gdzie wiersz nic nie robi), live = w okienku gra ruch. */
export function ExThumb({ ex, size = 58, tap, live }: { ex: Exercise; size?: number; tap?: boolean; live?: boolean }) {
  const hold = useHold(ex, tap, live), m = mark(ex.id);
  return <div className="ico stk" style={{ width: size, height: size }} {...hold}><ExPic ex={ex} />{m && <i>{m}</i>}</div>;
}
/** Sam obrazek ćwiczenia, bez ramki. */
export const ExPic = ({ ex }: { ex: Exercise }) => <img className="expic" src={src(ex)} alt="" draggable={false} loading="lazy" decoding="async" />;

// Rysuje tylko ostatnio otwarta postać: pod okienkiem nic się nie liczy.
const live: BodyScene[] = [], vis = new Map<BodyScene, boolean>();
const sync = () => live.forEach((s, i) => { s.paused = i < live.length - 1 || !vis.get(s); });

/** Postać wykonująca ćwiczenie; photo = nieruchome, ostre zdjęcie w tym samym kadrze co miniaturka. Zanim się wczyta, oraz gdy telefon nie ma WebGL2, widać obrazek. */
export function ExMotion({ ex, className = '', drag, slow, always, tap, photo }: { ex: Exercise; photo?: boolean; className?: string; drag?: boolean; slow?: boolean; always?: boolean; tap?: boolean }) {
  const box = useRef<HTMLDivElement>(null), scene = useRef<BodyScene>(), d = useRef<{ x: number; x0: number; t: number } | null>(null);
  const [on, setOn] = useState(false), id = moveId(ex), rate = slow ? .45 : 1, cur = useRef(rate); cur.current = rate;
  useEffect(() => {
    setOn(false);
    if (!always && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const cv = document.createElement('canvas'); let s: BodyScene | undefined, dead = false;
    const io = new IntersectionObserver(es => { if (s) { vis.set(s, es[es.length - 1].isIntersecting); sync(); } });
    Promise.all([import('../body3d/engine'), import('../motion/moves'), import('../motion/show'), import('../motion/look')]).then(([E, M, S, L]) => {
      if (dead || !box.current || !M.MOVES[id]) return;
      const x = EXERCISES.find(e => e.id === id), sex = getState().profile.sex === 'k' ? 'k' : 'm'; box.current.append(cv);
      s = new E.BodyScene(cv, sex, L.motionLook(x), () => { if (!dead) { s!.step(0); s!.draw(); setOn(true); } });
      const show = new S.Show(M.MOVES[id]()); show.top = !drag && L.upper(x); if (photo) { show.tight = true; show.freeze = show.m.key; s.still = true; } s.motion = show; s.ring = !!drag; s.fps = photo ? 5 : drag ? 60 : 30; s.rate = cur.current;
      scene.current = s; live.push(s); vis.set(s, true); sync(); io.observe(cv);
      return s.start(sex);
    }).catch(e => console.warn('Ruch ćwiczenia', e));
    return () => { dead = true; io.disconnect(); scene.current = undefined; if (s) { s.stop(); live.splice(live.indexOf(s), 1); vis.delete(s); sync(); } cv.remove(); };
  }, [id, drag, always, photo]);
  useEffect(() => { if (scene.current) scene.current.rate = rate; }, [rate]);
  const hold = useHold(ex, tap, true);
  const turn = {
    onPointerDown: (e: React.PointerEvent) => { d.current = { x: e.clientX, x0: e.clientX, t: performance.now() }; (e.currentTarget as Element).setPointerCapture(e.pointerId); },
    onPointerMove: (e: React.PointerEvent) => { const q = d.current, s = scene.current; if (!q || !s) return; const dx = e.clientX - q.x, now = performance.now(); s.yaw += dx * .55; s.spin = dx * .55 / Math.max(.008, (now - q.t) / 1000) * .5; q.x = e.clientX; q.t = now; },
    onPointerUp: () => { d.current = null; }, onPointerCancel: () => { d.current = null; }
  };
  return <div ref={box} className={'exmo ' + (on ? 'on ' : '') + className} role="img" aria-label={(photo ? '' : 'Ruch: ') + ex.name} {...(photo ? {} : drag ? turn : hold)}><ExPic ex={ex} /></div>;
}

/** Okienko ćwiczenia: w treningu animacja, gdzie indziej zdjęcie. Stoi raz w aplikacji, a otwiera je openMove. */
export function MovePopup(): ReactNode {
  const now = useSyncExternalStore(cb => { subs.add(cb); return () => subs.delete(cb); }, () => shown), ex = now?.ex, live = !!now?.live, [slow, setSlow] = useState(false);
  useEffect(() => {
    if (!ex) return; setSlow(false);
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopImmediatePropagation(); set(null); } };
    window.addEventListener('keydown', k, true); return () => window.removeEventListener('keydown', k, true);
  }, [ex]);
  if (!ex) return null;
  const like = moveId(ex) !== ex.id && EXERCISES.find(e => e.id === moveId(ex));
  return <div className="move-bg" onClick={() => set(null)}>
    <div className="move" role="dialog" aria-label={ex.name} onClick={e => e.stopPropagation()}>
      <div className="between"><h2 className="h3 display">{ex.name}</h2><button className="iconbtn" onClick={() => set(null)} aria-label="Zamknij">{I.x}</button></div>
      <div className="move-stage">{live ? <ExMotion ex={ex} drag always slow={slow} /> : <ExMotion ex={ex} photo always />}
        {live && <button className={'pill' + (slow ? ' on' : '')} onClick={() => setSlow(!slow)} aria-pressed={slow}>Wolniej</button>}</div>
      <div className="move-key small"><span><i className="a" />{MUSCLE_LABEL[ex.muscle]}</span>{ex.secondary.length > 0 && <span><i />{ex.secondary.map(m => MUSCLE_LABEL[m]).join(', ')}</span>}<span className="muted">{equipLabel(ex)}</span></div>
      {like && <p className="small muted">Na obrazku podobne ćwiczenie: {like.name}.</p>}
      {howTo(ex.id) && <p>{howTo(ex.id)}</p>}
    </div>
  </div>;
}
