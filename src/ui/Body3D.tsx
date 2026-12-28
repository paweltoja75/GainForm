import { useEffect, useRef, useState } from 'react';
import { BodyScene, type BodyLook, type Rgb } from '../body3d/engine';
import type { PoseId } from '../body3d/poses';
import type { Part } from '../logic/physique';
import { PARTS } from '../logic/physique';

export type BodyMode = 'form' | 'rest' | 'week';
export interface BodyData { size: Record<Part, number>; rest: Record<Part, number>; week: Record<string, number> }

const lin = (v: number) => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4;
/** Kolor z CSS (także zmienna motywu) na liczby liniowe dla grafiki 3D. */
function toRgb(css: string): Rgb {
  const c = document.createElement('canvas').getContext('2d')!; c.fillStyle = '#888'; c.fillStyle = css.trim(); c.fillRect(0, 0, 1, 1);
  const d = c.getImageData(0, 0, 1, 1).data; return [lin(d[0] / 255), lin(d[1] / 255), lin(d[2] / 255)];
}
const mix = (a: Rgb, b: Rgb, t: number): Rgb => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const STEEL: Rgb = [.075, .078, .088], SKIN: Rgb = [.022, .022, .025];

export function lookFor(el: Element, mode: BodyMode, d: BodyData, pick?: Part): BodyLook {
  const css = getComputedStyle(el), v = (n: string) => toRgb(css.getPropertyValue(n));
  const accent = v('--or'), green = v('--green'), red = v('--red'), amber = toRgb('#e0a000');
  // Mocno nasycony, trochę przyciemniony kolor motywu: na mięśniach ma wyglądać jak rozgrzany metal, nie jak plastik.
  const hot = accent.map(x => Math.pow(x, 1.12) * .88) as Rgb;
  const color: Record<string, Rgb> = {}, glow: Record<string, number> = {};
  PARTS.forEach(p => {
    if (mode === 'rest') {
      const r = d.rest[p] / 100;
      color[p] = r >= .85 ? mix(STEEL, green, .62) : r >= .55 ? amber.map(x => x * .8) as Rgb : red.map(x => Math.pow(x, 1.5) * .9) as Rgb;
      glow[p] = r >= .85 ? 0 : (1 - r) * .55;
    } else if (mode === 'week') {
      const n = d.week[p] || 0;
      color[p] = n >= 10 ? green.map(x => x * .85) as Rgb : n > 0 ? mix(STEEL, hot, .3 + .7 * n / 10) : STEEL;
      glow[p] = n >= 10 ? .12 : 0;
    } else {
      // Słabiej rozwinięta partia jest stalowa, a z rozwojem rozgrzewa się do koloru motywu.
      color[p] = mix(STEEL, hot, Math.min(1, .3 + d.size[p] * 1.15)); glow[p] = Math.max(0, d.size[p] - .6) * .2;
    }
  });
  return { grow: d.size, color, glow, accent, skin: SKIN, pick };
}

/** Pokaz: chwila luzu, poza, znowu luz. Kolejność dobrana tak, żeby co chwilę było widać inną stronę. */
const SHOW: [PoseId, number][] = [['stand', 2.2], ['ready', 1.8], ['biceps', 3.2], ['stand', 3], ['lats', 3], ['most', 2.8], ['stand', 3.2], ['side', 3.4], ['back', 4], ['stand', 3], ['abs', 3.2], ['ready', 2]];

/** Partia na środku kadru: przybliżenie, wysokość kamery i poza, w której najlepiej ją widać. */
const FOCUS: Record<Part, { zoom: number; y: number; pose: PoseId }> = {
  klatka: { zoom: 2, y: 4.8, pose: 'ready' }, plecy: { zoom: 1.7, y: 4.4, pose: 'back' }, barki: { zoom: 1.8, y: 5.4, pose: 'ready' }, biceps: { zoom: 1.6, y: 5.4, pose: 'biceps' },
  triceps: { zoom: 1.8, y: 4.6, pose: 'side' }, przedramiona: { zoom: 1.6, y: 4.4, pose: 'most' }, brzuch: { zoom: 2, y: 3.2, pose: 'abs' }, posladki: { zoom: 1.7, y: .8, pose: 'back' },
  czworoglowe: { zoom: 1.7, y: -.8, pose: 'biceps' }, dwuglowe: { zoom: 1.7, y: -.8, pose: 'back' }, lydki: { zoom: 1.9, y: -4.4, pose: 'back' }, kaptury: { zoom: 2, y: 5.8, pose: 'back' }
};

interface Props { sex: 'm' | 'k'; mode: BodyMode; data: BodyData; pose?: PoseId; pick?: Part; themeKey?: string; className?: string; ring?: boolean; turn?: boolean; drag?: boolean; onTap?: () => void; label: string }
/** Żywa postać 3D. Bez wybranej pozy sama przechodzi przez pokaz. Gdy telefon nie ma WebGL2, zostaje samo miejsce z informacją. */
export default function Body3D({ sex, mode, data, pose, pick, themeKey, className, ring = true, turn, drag, onTap, label }: Props) {
  const box = useRef<HTMLDivElement>(null), scene = useRef<BodyScene | null>(null);
  const [fail, setFail] = useState(false);
  const cur = useRef({ mode, data, pick }); cur.current = { mode, data, pick };

  const d = useRef<{ x: number; x0: number; t: number; moved: boolean } | null>(null);
  // Płótno powstaje razem ze sceną: po jej zamknięciu oddaje kontekst grafiki i nie da się go użyć drugi raz.
  useEffect(() => {
    const cv = document.createElement('canvas'); cv.style.opacity = '0'; box.current!.prepend(cv); setFail(false);
    let s: BodyScene | undefined, dead = false;
    const bad = (e: unknown) => { console.warn('Postać 3D', e); if (!dead) setFail(true); };
    try {
      s = new BodyScene(cv, sex, lookFor(cv, cur.current.mode, cur.current.data, cur.current.pick), () => { cv.style.opacity = '1'; });
      s.ring = ring; s.fps = drag ? 60 : 30; s.still = !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches; scene.current = s;
      s.start(sex).catch(bad);
    } catch (e) { bad(e); }
    // Poza ekranem nic nie rysujemy.
    const io = new IntersectionObserver(es => { if (s) s.paused = !es[es.length - 1].isIntersecting; }); io.observe(cv);
    return () => { dead = true; io.disconnect(); s?.stop(); scene.current = null; cv.remove(); };
  }, [sex, ring, drag]);

  // Motyw zmienia atrybut na <html>, a kolory czytamy dopiero po nałożeniu stylów.
  useEffect(() => { const id = requestAnimationFrame(() => { if (scene.current && box.current) scene.current.look = lookFor(box.current, mode, data, pick); }); return () => cancelAnimationFrame(id); }, [mode, data, pick, themeKey, sex, ring, drag]);

  useEffect(() => {
    const s = scene.current; if (!s) return;
    const f = pick && FOCUS[pick]; s.view = f ? { zoom: f.zoom, y: f.y } : { zoom: 1, y: .2 };
    const fixed = pose || f?.pose;
    if (fixed) { s.setPose(fixed); return; }
    if (turn) { s.setPose('stand'); const id = setInterval(() => { s.spin = 24; }, 100); return () => clearInterval(id); }
    if (s.still) { s.setPose('ready'); return; }
    let i = 0, t = 0;
    const next = () => { if (d.current?.moved) { t = window.setTimeout(next, 1500); return; } s.setPose(SHOW[i][0]); t = window.setTimeout(next, SHOW[i][1] * 1000); i = (i + 1) % SHOW.length; };
    next(); return () => clearTimeout(t);
  }, [pose, pick, turn, sex, ring, drag]);

  const down = (e: React.PointerEvent) => { if (!drag) return; d.current = { x: e.clientX, x0: e.clientX, t: performance.now(), moved: false }; };
  const move = (e: React.PointerEvent) => {
    const q = d.current, s = scene.current; if (!q || !s) return;
    const dx = e.clientX - q.x, now = performance.now(); if (!q.moved && Math.abs(e.clientX - q.x0) < 6) return;
    if (!q.moved) { q.moved = true; (e.currentTarget as Element).setPointerCapture(e.pointerId); }
    s.yaw += dx * .55; s.spin = dx * .55 / Math.max(.008, (now - q.t) / 1000) * .6; q.x = e.clientX; q.t = now;
  };
  const up = () => { const q = d.current; d.current = null; if (q && !q.moved) onTap?.(); };
  return (
    <div ref={box} className={'body3d ' + (className || '')} role="img" aria-label={label} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={() => { d.current = null; }}>
      {fail && <div className="body3d-msg small muted">Ten telefon nie pokaże postaci 3D. Rozwój mięśni zobaczysz na liście.</div>}
    </div>
  );
}
