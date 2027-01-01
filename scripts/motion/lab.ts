// Warsztat: rysuje ćwiczenia w przeglądarce bez ekranu. Używa go render.mjs (miniaturki i arkusze do sprawdzania).
import { BodyScene, GROUPS } from '../../src/body3d/engine';
import { MOVES } from '../../src/motion/moves';
import { Show } from '../../src/motion/show';
import { motionLook } from '../../src/motion/look';
import { EXERCISES } from '../../src/data/exercises';

const cv = document.getElementById('c') as HTMLCanvasElement;
let s: BodyScene | undefined;
Object.assign(window, {
  ids: () => EXERCISES.map(e => e.id), has: () => Object.keys(MOVES), groups: GROUPS,
  async shot(id: string, t: number | null, size: number, sex: 'm' | 'k' = 'm', yaw?: number, bg?: string) {
    cv.style.width = cv.style.height = size + 'px';
    if (!s || s.female !== (sex === 'k')) { s?.stop(); s = new BodyScene(cv, sex, motionLook(undefined)); s.ring = false; await s.start(sex); cancelAnimationFrame((s as unknown as { raf: number }).raf); (s as unknown as { tick: () => void }).tick = () => {}; }
    const ex = EXERCISES.find(e => e.id === id); s.look = motionLook(ex); const sh = new Show(MOVES[id]()); if (yaw !== undefined) sh.yaw = yaw; sh.freeze = t ?? sh.m.key; sh.tight = t === null; sh.top = !!ex && /barki|biceps|triceps|przed|kaptur|szyja/.test(ex.muscle); s.motion = sh;
    (s as unknown as { first: boolean }).first = true; s.step(0); s.draw();
    const b = sh.body!, miss = [b.l.miss, b.r.miss, b.ll.miss, b.rl.miss].map(x => +x.toFixed(2)), o = document.createElement('canvas'); o.width = o.height = cv.width; const x = o.getContext('2d')!;
    if (bg) { x.fillStyle = bg; x.fillRect(0, 0, o.width, o.height); } x.drawImage(cv, 0, 0);
    return { url: o.toDataURL('image/webp', .86), miss };
  }
});
