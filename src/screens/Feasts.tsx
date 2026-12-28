import { useEffect, useMemo, useState } from 'react';
import { getState, todayStr, useStore } from '../store';
import { addFeast, feastCalendar, feastsNow, matesOf, omen, setFeast, NNN_DAYS, type FeastNow } from '../logic/feasts';
import { spanLabel } from '../logic/events';
import { copyText, haptic, isNative } from '../native';
import { Share } from '@capacitor/share';
import { myCard } from '../logic/ranking';
import { shareCode } from '../logic/live';
import { AddFriend } from './Badges';
import { Sheet, toast } from '../ui/common';

const kcal = (x: FeastNow) => x.feast.kcal && x.log.n ? ` · ok. ${(x.log.n * x.feast.kcal).toLocaleString('pl-PL')} kcal` : '';
const win = (x: FeastNow) => { haptic('success'); toast(`${x.feast.icon} ${x.feast.done}`, 4500); };

function status(x: FeastNow) {
  if (x.log.lost) return 'Tym razem się nie udało. Wracasz za rok!';
  if (x.log.done) return '✓ Zaliczone' + (x.feast.unit ? `: ${x.log.n} / ${x.feast.goal} ${x.feast.unit}` : '') + kcal(x);
  if (x.feast.id === 'nnn') return x.confirm ? 'Koniec! Potwierdź wynik' : x.day ? `Dzień ${x.day} z ${NNN_DAYS}` : 'Wchodzisz w to?';
  return x.feast.unit ? `${x.log.n} / ${x.feast.goal} ${x.feast.unit}${kcal(x)}` : 'Dotknij, żeby zobaczyć szczegóły';
}

/** Dzisiejsze święto na ekranie Dziś: karta ze zdjęciem jego motywu. W zwykły dzień nie ma tu nic. */
export function FeastCards() {
  const st = useStore(s => s);
  const [open, setOpen] = useState<string | null>(null);
  const [, tick] = useState(0);
  // Aplikacja otwarta o północy w Sylwestra ma sama pokazać Nowy Rok.
  useEffect(() => { const t = setInterval(() => tick(n => n + 1), 60000); return () => clearInterval(t); }, []);
  const list = feastsNow(st), cur = list.find(x => x.key === open);
  const add = (x: FeastNow) => { if (addFeast(x, 1)) win(x); else haptic('light'); };
  return (
    <>
      {list.map(x => {
        const done = !!x.log.done, tap = x.feast.id !== 'nnn' && (!done || !!x.feast.unit), pct = x.day ? x.day / NNN_DAYS : x.log.n / x.feast.goal;
        return (
          <div key={x.key} className="feast" data-theme={x.feast.id} onClick={() => setOpen(x.key)}>
            <div className="grow">
              <div className="feast-tag">{x.feast.icon} {x.feast.name === x.feast.title ? 'Wyzwanie miesiąca' : x.feast.name}</div>
              <h3>{x.feast.title}</h3>
              <div className="feast-s">{status(x)}</div>
            </div>
            {tap && <button className="feast-add" onClick={e => { e.stopPropagation(); add(x); }} aria-label={x.feast.unit ? `Dodaj: ${x.feast.unit}` : 'Zrobione'}>{x.feast.unit ? '+1' : '✓'}</button>}
            {!x.log.lost && <i className="feast-bar" style={{ width: Math.min(1, pct) * 100 + '%' }} />}
          </div>
        );
      })}
      {cur && <FeastSheet x={cur} onAdd={() => add(cur)} onClose={() => setOpen(null)} />}
    </>
  );
}

function FeastSheet({ x, onAdd, onClose }: { x: FeastNow; onAdd: () => void; onClose: () => void }) {
  const { feast: f, log } = x, done = !!log.done, name = useStore(s => s.profile.name);
  const [adding, setAdding] = useState(false);
  const hide = () => { setFeast(x.key, l => { l.off = true; }); onClose(); toast('Ukryte. Wróci za rok.'); };
  return (<>
    <Sheet onClose={onClose} title={`${f.icon} ${f.title}`}>
      <div className="feast-pic" data-theme={f.id} />
      <p>{f.text}</p>
      {f.id === 'nnn' ? <>
        <div className="center display" style={{ fontSize: 26 }}>{status(x)}</div>
        {!x.day && <button className="btn or block big mt12" onClick={() => { setFeast(x.key, l => { l.n = 0; }); haptic('success'); toast('Jesteś w grze. Trzymaj się!'); }}>Wchodzę w to</button>}
        {!!x.day && !done && !log.lost && <>
          {x.confirm ? <button className="btn or block big mt12" onClick={() => { setFeast(x.key, l => { l.n = 1; l.done = todayStr(); }); win(x); }}>Cały listopad zaliczony</button>
            : <p className="small muted center">Licznik idzie sam. Wynik potwierdzisz 30 listopada od 20:00 albo do 3 grudnia.</p>}
          <button className="btn ghost block mt8 muted" onClick={() => setFeast(x.key, l => { l.lost = todayStr(); })}>Nie udało się</button>
        </>}
        {!!log.lost && <button className="btn ghost block mt12" onClick={() => setFeast(x.key, l => { delete l.lost; })}>↺ Cofnij, to pomyłka</button>}
        {done && <button className="btn ghost block mt12" onClick={() => setFeast(x.key, l => { l.n = 0; delete l.done; })}>↺ Cofnij</button>}
      </> : <>
        {f.unit && <div className="center display" style={{ fontSize: 34 }}>{log.n} / {f.goal} {f.unit}</div>}
        {!!kcal(x) && <div className="center small muted">{kcal(x).slice(3)}, orientacyjnie</div>}
        {(!done || f.unit) && <button className="btn or block big mt12" onClick={onAdd}>{f.unit ? '+1' : f.omens ? '🔑 Przelej wosk' : '✓ Zrobione'}</button>}
        {log.n > 0 && <button className="btn ghost block mt8" onClick={() => addFeast(x, -1)}>↺ Cofnij</button>}
      </>}
      {done && <p className="center small" style={{ color: 'var(--green)', fontWeight: 800 }}>✓ {f.done}</p>}
      {done && f.omens && <div className="card center pop" style={{ fontWeight: 800 }}>🔮 {omen(x, name)}</div>}
      {(f.id !== 'nnn' || !!x.day) && <Mates x={x} onPaste={() => setAdding(true)} />}
      {!done && !log.lost && !(f.id === 'nnn' && x.day) && <button className="btn ghost block mt8 muted" onClick={hide}>Ukryj w tym roku</button>}
      <p className="tiny muted center">Zaliczone wyzwania dają odznaki w Lidze, w dziale Święta.</p>
    </Sheet>
    {adding && <AddFriend onClose={() => setAdding(false)} myId={myCard(getState()).id} />}
  </>);
}

/** To samo wyzwanie u znajomych. Wyniki przychodzą w kodach, które wysyłacie sobie w dowolnym komunikatorze. */
function Mates({ x, onPaste }: { x: FeastNow; onPaste: () => void }) {
  const st = useStore(s => s), mates = matesOf(st, x.key), { feast: f, log } = x;
  const how = (n: number, done?: boolean, lost?: boolean) => lost ? 'odpada' : f.unit ? `${n} / ${f.goal} ${f.unit}${done ? ' ✓' : ''}` : done ? '✓ zaliczone' : 'w trakcie';
  const send = async () => {
    const code = shareCode(st, { feast: { key: x.key, n: log.n, done: !!log.done, lost: !!log.lost } });
    const text = `${f.icon} ${f.name}: ${f.title}. Mój wynik: ${how(log.n, !!log.done, !!log.lost)}. Dasz radę? Otwórz to wyzwanie w GainForm, wybierz „Wklej kod znajomego” i wklej całą wiadomość:\n${code}`;
    if (isNative()) { try { await Share.share({ text, dialogTitle: 'Wyślij wyzwanie znajomemu' }); return; } catch { return; } }
    await copyText(text); toast('Skopiowano wyzwanie. Wyślij je znajomemu.');
  };
  return (
    <div className="card tight mt12">
      <b className="small">🤜🤛 Ze znajomym</b>
      {mates.map((m, i) => <div key={i} className="between small mt8"><span>{m.name}</span><b>{how(m.n, m.done, m.lost)}</b></div>)}
      {!!mates.length && !!f.unit && <div className="between small mt8"><span className="muted">Razem z Tobą ({f.unit})</span><b className="or">{log.n + mates.reduce((a, m) => a + m.n, 0)}</b></div>}
      {!mates.length && <div className="tiny muted mt8">Wyślij wyzwanie, a znajomy odeśle Ci swój kod. Gdy zaliczycie oboje, rośnie odznaka Duet.</div>}
      <div className="row mt8"><button className="btn grow" onClick={send}>Wyślij wyzwanie</button><button className="btn grow" onClick={onPaste}>Wklej kod znajomego</button></div>
    </div>
  );
}

/** Terminarz wyzwań pod odznakami działu „Święta”. */
export function FeastList() {
  const st = useStore(s => s);
  const list = useMemo(() => feastCalendar(st), [st]);
  return (
    <>
      <div className="sec-title">Kalendarz wyzwań</div>
      <div className="card tight small muted">W dniu święta karta wyzwania pojawia się na ekranie Dziś.</div>
      {list.map(({ feast: f, next, wins }) => (
        <div key={f.id} className="li">
          <div className="ico feast-ico" data-theme={f.id}>{f.icon}</div>
          <div className="grow"><div className="t">{f.title}</div><div className="s">{f.name !== f.title && f.name + ' · '}{spanLabel(next)}</div></div>
          {wins > 0 && <b className="small" style={{ color: 'var(--green)' }}>✓{wins > 1 ? ' ×' + wins : ''}</b>}
        </div>
      ))}
    </>
  );
}
