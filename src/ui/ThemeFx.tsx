import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import { useStore } from '../store';
import { themeById } from '../logic/themes';

const COUNT = 14;
/** Delikatny ruch w tle motywu (bąbelki, śnieg, iskry…). Wygląd i animacje: src/themes.css. */
export function ThemeFx() {
  const still = useStore(s => s.settings.themeStill);
  // Motyw czytam ze strony, a nie z ustawień, bo przy przymierzaniu różni się od założonego.
  const [id, setId] = useState(document.documentElement.dataset.theme);
  useEffect(() => {
    const read = () => setId(document.documentElement.dataset.theme), o = new MutationObserver(read);
    o.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] }); read();
    return () => o.disconnect();
  }, []);
  // Przelewanie się materiału w cyfrze poziomu (src/themes.css) działa wtedy, gdy ruch w tle.
  useEffect(() => { const d = document.documentElement.dataset; if (!still) d.live = '1'; return () => { delete d.live; }; }, [still]);
  const fx = themeById(id).fx;
  const bits = useMemo(() => Array.from({ length: COUNT }, (_, i) => {
    const r = (a: number, b: number) => a + Math.random() * (b - a), d = fx === 'rain' || fx === 'storm' ? r(1.1, 2.2) : r(9, 20);
    return { '--x': (i + r(0, 1)) / COUNT * 100 + '%', '--y': r(4, 88) + '%', '--s': (fx === 'star' ? r(8, 20) : r(6, 14)) + 'px', '--w': r(-46, 46) + 'px', '--d': d + 's', '--o': -r(0, d) + 's' } as CSSProperties;
  }), [fx]);
  if (still || !fx) return null;
  const cls = fx === 'storm' ? 'rain fx-storm' : fx === 'lava' ? 'ember fx-lava' : fx;
  return <div className={'fx fx-' + cls} aria-hidden="true">{fx !== 'aurora' && bits.map((s, i) => <i key={i} style={s} />)}</div>;
}
