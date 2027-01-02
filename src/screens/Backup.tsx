import { useEffect, useRef, useState } from 'react';
import { useStore } from '../store';
import { isNative, exactAlarms, notificationsOn, openExactAlarms, turnOnNotifications } from '../native';
import { HEALTH_PERMS_V, healthAvailable, healthConnect } from '../health';
import { update } from '../store';
import { MIN_PASSWORD, isBackupFile } from '../logic/backupFile';
import { afterRestore, afterRestoreDone, lastWorkout, readBackup, restore, summary, undoAt, undoRestore, type Had, type Parsed } from '../logic/restore';
import { backupProblem, backupToFolder, disableBackup, pickFolder, setPassword, useBackup } from '../logic/backup';
import { refreshReminders } from '../logic/ops';
import { syncWater } from '../logic/water';
import { Full, I, Sheet, Toggle, toast } from '../ui/common';
import { KeySheet } from './Diet';

const when = (t: number) => new Date(t).toLocaleString('pl-PL', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' });
const day = (d: string) => new Date(d + 'T12:00').toLocaleDateString('pl-PL', { day: 'numeric', month: 'long', year: 'numeric' });
const msg = (e: unknown) => (e as Error)?.message || 'Coś się nie udało. Spróbuj ponownie.';

/** Wiersz w Profilu. */
export function BackupRow() {
  const b = useBackup(), [open, setOpen] = useState(false), bad = backupProblem(b);
  return (
    <>
      <button className="set-row" style={{ width: '100%', textAlign: 'left', ...(bad ? { borderColor: 'var(--red)' } : {}) }} onClick={() => setOpen(true)}>
        <span className="t">🔐 Kopia z hasłem i nowy telefon<div className="s">{bad ? '⚠️ ' + bad : b?.enabled ? 'Ostatnia udana kopia: ' + (b.okAt ? when(b.okAt) : 'jeszcze nie ma') : 'Wyłączona · wszystkie dane w jednym zaszyfrowanym pliku'}</div></span>{I.next}
      </button>
      {open && <BackupScreen onClose={() => setOpen(false)} />}
    </>
  );
}

/** Ostrzeżenie na ekranie Dziś. Gdy wszystko działa albo kopia jest wyłączona, nic nie pokazuje. */
export function BackupWarning() {
  const b = useBackup(), [open, setOpen] = useState(false), bad = backupProblem(b);
  return (
    <>
      {bad && <div className="arc" role="alert" style={{ borderColor: 'var(--red)' }} onClick={() => setOpen(true)}>
        <span style={{ fontSize: 22 }}>⚠️</span>
        <div className="grow"><div className="t">KOPIA ZAPASOWA SIĘ NIE UDAŁA</div><div className="s">{bad} {b!.okAt ? 'Ostatnia udana: ' + when(b!.okAt) + '.' : 'Nie ma jeszcze żadnej udanej kopii.'} Dotknij, aby naprawić.</div></div>
      </div>}
      {open && <BackupScreen onClose={() => setOpen(false)} />}
    </>
  );
}

export function BackupScreen({ onClose }: { onClose: () => void }) {
  const b = useBackup(), bad = backupProblem(b);
  const [sheet, setSheet] = useState<null | 'password' | 'off' | 'restore' | 'undo' | 'after'>(null);
  const [busy, setBusy] = useState(false);
  const undo = undoAt();
  const run = async (fn: () => Promise<void>) => { setBusy(true); try { await fn(); } catch (e) { toast(msg(e), 5000); } finally { setBusy(false); } };
  const now = () => run(async () => { await backupToFolder(); toast('Kopia zapisana i sprawdzona ✓'); });
  const folder = () => run(async () => { if (await pickFolder() && b?.enabled) { await backupToFolder(); toast('Nowy folder działa, kopia zapisana ✓'); } });
  return (
    <Full title="Kopia zapasowa" onClose={onClose}>
      <p className="small muted">Wszystkie Twoje dane w jednym pliku zaszyfrowanym hasłem. Plik zostaje w telefonie, aplikacja nigdzie go nie wysyła.</p>
      <div className="set-row"><div className="t">Kopia raz w tygodniu<div className="s">także przy zamkniętej aplikacji; w folderze zostaje 5 ostatnich</div></div>
        <Toggle label="Kopia raz w tygodniu" on={!!b?.enabled} onChange={v => { if (!isNative()) { toast('Działa w aplikacji na telefonie.'); return; } setSheet(v ? 'password' : 'off'); }} /></div>
      {b?.enabled && <>
        <div className="card tight" style={bad ? { borderColor: 'var(--red)' } : undefined} role="status">
          <b className="small">{b.okAt ? 'Ostatnia udana kopia: ' + when(b.okAt) : 'Nie ma jeszcze żadnej udanej kopii'}</b>
          {b.okName && <div className="tiny muted" style={{ overflowWrap: 'anywhere' }}>{b.okName}</div>}
          {bad && <div className="small mt8" style={{ color: 'var(--red)' }}>⚠️ {b.errorAt ? 'Próba ' + when(b.errorAt) + ' się nie udała. ' : ''}{bad}</div>}
        </div>
        <button className="btn or block big mb8" disabled={busy} onClick={now}>{busy ? 'Zapisuję i sprawdzam…' : 'Zrób kopię teraz'}</button>
        <button className="set-row" style={{ width: '100%', textAlign: 'left' }} disabled={busy} onClick={folder}><span className="t">📁 Folder<div className="s">{b.folder || 'pamięć telefonu'}</div></span>{I.next}</button>
        <button className="set-row" style={{ width: '100%', textAlign: 'left' }} disabled={busy} onClick={() => setSheet('password')}><span className="t">🔑 Zmień hasło<div className="s">starsze kopie dalej otwiera stare hasło</div></span>{I.next}</button>
      </>}
      <div className="sec-title">Przywracanie</div>
      <button className="btn block mb8" onClick={() => setSheet('restore')}>Przywróć z kopii</button>
      {afterRestore() && <button className="btn block mb8" onClick={() => setSheet('after')}>Co włączyć od nowa</button>}
      {undo && <button className="btn ghost block muted" onClick={() => setSheet('undo')}>Cofnij przywracanie z {when(undo)}…</button>}
      <p className="tiny muted mt8">W kopii nie ma klucza Gemini, kluczy ligi ani hasła. Na nowym telefonie pokażemy, co trzeba włączyć od nowa.</p>

      {sheet === 'password' && <PasswordSheet onClose={() => setSheet(null)} />}
      {sheet === 'restore' && <RestoreSheet onClose={() => setSheet(null)} />}
      {sheet === 'after' && <AfterRestore onClose={() => setSheet(null)} />}
      {sheet === 'off' && <Sheet onClose={() => setSheet(null)} title="Wyłączyć kopię?">
        <p className="muted">Nowe kopie przestaną powstawać, a telefon zapomni klucz. Gotowe pliki zostaną w folderze i dalej otworzysz je swoim hasłem.</p>
        <button className="btn danger block" disabled={busy} onClick={() => run(async () => { await disableBackup(); setSheet(null); })}>Wyłącz kopię</button>
      </Sheet>}
      {sheet === 'undo' && <Sheet onClose={() => setSheet(null)} title="Cofnąć przywracanie?">
        <p className="muted">Wrócą dane sprzed {undo ? when(undo) : 'przywracania'}. To, co dodano później, zniknie.</p>
        <button className="btn danger block" onClick={() => { try { undoRestore(); location.reload(); } catch (e) { toast(msg(e), 5000); } }}>Cofnij przywracanie</button>
      </Sheet>}
    </Full>
  );
}

/** Nowe hasło, przy pierwszym włączeniu także folder, a na koniec od razu pierwsza kopia. */
function PasswordSheet({ onClose }: { onClose: () => void }) {
  const b = useBackup();
  const [a, setA] = useState(''), [c, setC] = useState(''), [seen, setSeen] = useState(false), [busy, setBusy] = useState(false);
  const bad = a.length < MIN_PASSWORD ? `Hasło musi mieć co najmniej ${MIN_PASSWORD} znaków.` : a !== c ? 'Hasła nie są takie same.' : '';
  const save = async () => {
    setBusy(true);
    try {
      if (!b?.folderOk && !await pickFolder()) return;
      await setPassword(a);
      try { await backupToFolder(); toast('Kopia zapisana i sprawdzona ✓', 4000); }
      catch (e) { if ((e as { code?: string }).code !== 'EXISTS') throw e; toast('Hasło zmienione. Za minutę zrób nową kopię, bo ostatnia ma jeszcze stare hasło.', 6000); }
      onClose();
    } catch (e) { toast(msg(e), 5000); } finally { setBusy(false); }
  };
  return (
    <Sheet onClose={onClose} title={b?.enabled ? 'Nowe hasło do kopii' : 'Hasło do kopii'}>
      <p className="small"><b>Zapisz to hasło w bezpiecznym miejscu.</b> Bez niego nikt nie otworzy kopii, my też nie. Nie da się go odzyskać.</p>
      <label className="f" htmlFor="bk-a">Hasło</label><input id="bk-a" type={seen ? 'text' : 'password'} value={a} onChange={e => setA(e.target.value)} autoComplete="new-password" autoCapitalize="off" />
      <label className="f" htmlFor="bk-c">Powtórz hasło</label><input id="bk-c" type={seen ? 'text' : 'password'} value={c} onChange={e => setC(e.target.value)} autoComplete="new-password" autoCapitalize="off" />
      <button className="btn ghost small mt8" onClick={() => setSeen(!seen)}>{seen ? 'Ukryj hasło' : 'Pokaż hasło'}</button>
      <p className="tiny muted" role="status">{(a || c) && bad ? bad : b?.folderOk ? ' ' : 'W następnym kroku wybierzesz folder. Możesz tam utworzyć nowy, np. GainForm.'}</p>
      <button className="btn or block big" disabled={!!bad || busy} onClick={save}>{busy ? 'Zapisuję i sprawdzam…' : b?.folderOk ? 'Zapisz hasło i zrób kopię' : 'Wybierz folder'}</button>
    </Sheet>
  );
}

export function RestoreSheet({ onClose }: { onClose: () => void }) {
  const cur = useStore(s => s);
  const input = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<Uint8Array<ArrayBuffer> | null>(null);
  const [pw, setPw] = useState(''), [busy, setBusy] = useState(false), [err, setErr] = useState(''), [p, setP] = useState<Parsed | null>(null);
  const read = async (f: Uint8Array<ArrayBuffer>, pass: string) => { setBusy(true); setErr(''); try { setP(await readBackup(f, pass)); } catch (e) { setErr(msg(e)); } finally { setBusy(false); } };
  const pick = async (f?: File) => {
    if (!f) return;
    setErr(''); setPw(''); setP(null);
    try {
      const data = new Uint8Array(await f.arrayBuffer());
      setFile(data);
      if (!isBackupFile(data)) await read(data, '');
    } catch { setErr('Nie da się odczytać tego pliku.'); }
  };
  const go = () => { try { restore(p!); location.reload(); } catch (e) { setErr(msg(e)); } };
  const mine = lastWorkout(cur), theirs = p ? lastWorkout(p.state) : '';
  return (
    <Sheet onClose={onClose} title="Przywróć z kopii">
      <input ref={input} type="file" hidden onChange={e => { pick(e.target.files?.[0]); e.target.value = ''; }} />
      {!p && <>
        <p className="small muted">Wybierz plik gainform-….backup. Starsze kopie .json też działają.</p>
        <button className={'btn block' + (file ? '' : ' or')} disabled={busy} onClick={() => input.current?.click()}>{file ? 'Wybierz inny plik' : 'Wybierz plik kopii'}</button>
        {file && isBackupFile(file) && <form onSubmit={e => { e.preventDefault(); if (pw && !busy) read(file, pw); }}>
          <label className="f" htmlFor="bk-r">Hasło do tej kopii</label><input id="bk-r" type="password" value={pw} onChange={e => setPw(e.target.value)} autoComplete="off" />
          <button className="btn or block big mt12" disabled={!pw || busy}>{busy ? 'Otwieram…' : 'Pokaż, co jest w kopii'}</button>
        </form>}
      </>}
      {p && <>
        <div className="card tight"><b>{p.at ? 'Kopia z ' + when(p.at) : 'Kopia bez zapisanej daty'}</b><div className="tiny muted">{p.version ? 'GainForm ' + p.version : 'Starszy format kopii'}{theirs ? ' · ostatni trening ' + day(theirs) : ''}</div></div>
        <div className="card tight small">
          {p.state.profile.name && <div className="between" style={{ padding: '3px 0' }}><span>Profil</span><b>{p.state.profile.name}</b></div>}
          {summary(p.state, p.local).map(([k, n]) => <div key={k} className="between" style={{ padding: '3px 0' }}><span>{k}</span><b>{n}</b></div>)}
          <div className="muted mt8">Do tego cele, ustawienia, poziom, odznaki i motywy.</div>
        </div>
        {cur.onboarded && <p className="small"><b>Obecne dane zostaną zastąpione.</b> Treningi na telefonie: {cur.workouts.length}{mine ? `, ostatni ${day(mine)}` : ''}. Odłożymy je i w razie czego cofniesz przywracanie.</p>}
        {mine > theirs && <p className="small" style={{ color: 'var(--red)' }}>⚠️ Na telefonie są nowsze treningi niż w kopii.</p>}
        <button className="btn or block big" onClick={go}>Przywróć te dane</button>
        <button className="btn ghost block mt8" onClick={onClose}>Anuluj</button>
      </>}
      {err && <p className="small" role="alert" style={{ color: 'var(--red)' }}>{err}</p>}
    </Sheet>
  );
}

/** Lista po przeniesieniu. Stan zgód sprawdza na bieżąco, resztę użytkownik odhacza sam przyciskiem „Gotowe”. */
export function AfterRestore({ onClose }: { onClose: () => void }) {
  const st = useStore(s => s), b = useBackup(), s = st.settings;
  const [had] = useState<Had | null>(afterRestore);
  const [notif, setNotif] = useState<boolean | null>(null), [exact, setExact] = useState<boolean | null>(null);
  const [sub, setSub] = useState<null | 'key' | 'backup'>(null);
  const look = () => { notificationsOn().then(setNotif); exactAlarms().then(setExact); };
  useEffect(() => { look(); document.addEventListener('visibilitychange', look); return () => document.removeEventListener('visibilitychange', look); }, []);
  const reminders = s.remindersOn || s.waterBar || s.waterRemind;
  const health = async () => {
    const a = await healthAvailable();
    if (!a.ok) { toast(a.reason || 'Health Connect niedostępny', 5000); return; }
    const ok = await healthConnect();
    update(x => { x.health.connected = ok; if (ok) x.health.permsV = HEALTH_PERMS_V; });
    if (!ok) toast('Nie przyznano dostępu.', 4000);
  };
  const rows: { t: string; s: string; done?: boolean; go?: () => void; label?: string }[] = [
    { t: '🔔 Powiadomienia', s: reminders ? 'przypomnienia, woda, koniec przerwy' : 'koniec przerwy i trening w toku', done: notif === true, label: 'Włącz', go: async () => {
      if (await turnOnNotifications()) { refreshReminders(); syncWater(); } else toast('Włącz je w ustawieniach telefonu: Aplikacje → GainForm → Powiadomienia.', 6000);
      look();
    } },
    ...(exact === null ? [] : [{ t: '⏱️ Alarmy i przypomnienia', s: 'koniec przerwy co do sekundy', done: exact, label: 'Włącz', go: openExactAlarms }]),
    ...(had?.health ? [{ t: '⌚ Health Connect', s: 'kroki, sen, tętno i waga z zegarka', done: st.health.connected, label: 'Połącz', go: health }] : []),
    { t: '🔐 Kopia raz w tygodniu', s: 'nowe hasło i folder na tym telefonie', done: !!b?.enabled, label: 'Ustaw', go: () => setSub('backup') },
    ...(had?.gemini ? [{ t: '🤖 Klucz Gemini', s: 'analiza posiłków i filmów', done: !!s.geminiKey, label: 'Wklej', go: () => setSub('key') }] : []),
    ...(had?.live ? [{ t: '🏆 Twój kod ligi', s: 'wyślij znajomym nowy kod w zakładce Liga, stary już się nie odświeża', done: !!st.live?.on }] : []),
    ...(had?.liveFriends ? [{ t: '👥 Kody znajomych', s: 'poproś o nowe kody, do tego czasu widać ostatnie wyniki', done: st.friends.length > 0 && st.friends.every(f => f.live) }] : []),
    ...(s.waterRemind || s.creatineRemind ? [{ t: '⌚ Alerty na zegarku', s: 'włącz GainForm w aplikacji zegarka, np. Zepp' }] : []),
    { t: '🎤 Mikrofon i aparat', s: 'telefon zapyta przy pierwszym użyciu' },
    ...(s.ttsVoice !== undefined ? [{ t: '🗣️ Głos medytacji', s: 'sprawdź w Narzędziach, telefon może mieć inne głosy' }] : [])
  ];
  return (
    <>
    <Sheet onClose={onClose} title="Dane są na miejscu">
      <p className="small muted">Przywrócone treningi: {st.workouts.length}. Tego Android nie pozwala przenieść albo celowo nie ma w kopii:</p>
      {rows.map(r => <div key={r.t} className="set-row"><div className="t">{r.t}<div className="s">{r.s}</div></div>{r.done ? <span className="or" aria-label="włączone">✓</span> : r.go && <button className="btn" onClick={r.go}>{r.label}</button>}</div>)}
      <button className="btn or block big mt8" onClick={() => { afterRestoreDone(); onClose(); }}>Gotowe</button>
      <p className="tiny muted center">Zamknij bez „Gotowe”, a lista zostanie w Profilu → Kopia z hasłem i nowy telefon.</p>
    </Sheet>
    {sub === 'key' && <KeySheet onClose={() => setSub(null)} />}
    {sub === 'backup' && <PasswordSheet onClose={() => setSub(null)} />}
    </>
  );
}
