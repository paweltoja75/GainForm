// Ile naprawdę dźwigasz na maszynie i jakiemu ćwiczeniu z wolnym ciężarem to odpowiada.
//
// Rekordy, tonaż, XP i podpowiedzi zostają w kilogramach z maszyny. Przeliczenie jest tylko do porównań i do indeksu siły.
//
// 1) Wózek na szynach (suwnica 45°, hack): nogi czują część ciężaru równą sin 45° ≈ 0,7, bo resztę trzymają szyny.
//    Do talerzy dochodzi wózek. W przysiadzie dźwigasz sztangę i ok. 88% masy ciała, więc:
//    sztanga = (talerze + wózek) · 0,7 − 0,88 · masa ciała. To górna granica: wzór nie zna głębokości ani oparcia pleców.
//    Druga granica to pomiar na 60 mężczyznach: przysiad = 0,354 · suwnica + 2,2 kg (J Strength Cond Res 2004, PMID 15320657).
//    Wózki suwnic według producentów: 45–76 kg, hack 36–48 kg. Domyślnie 45 i 40, można poprawić przy ćwiczeniu.
// 2) Maszyny na talerze Hammer Strength: maks wyższy niż z wolnym ciężarem o 46% (klatka), 56% (barki) i 30% (modlitewnik);
//    31 mężczyzn (J Strength Cond Res 2010, PMID 20940634).
// 3) Smith: wyciskanie leżąc ze sztangą cięższe o 3% (PMID 21225489) do 12% u mężczyzn i 28% u kobiet, przysiad lżejszy o 2% i 7% (PMID 15705030).
// 4) Ściąganie drążka: maks 0,93 masy ciała przy maksie podciągania 1,16 (razem z ciałem); u kobiet 0,55 i 0,73 (PMID 19387371).
// Dźwignie i krzywki pozostałych maszyn są różne, więc dla nich nie ma uczciwego przelicznika.
import type { AppState } from '../types';
import type { Exercise } from '../data/exercises';

export const SLIDE = 0.7;
const LEGS_BODY = 0.88;

type Rule =
  | { kind: 'sled'; base: number; body?: boolean; to?: string } // wózek na szynach; body = jedziesz razem z wózkiem
  | { kind: 'ratio'; to: string; m: [number, number]; k: [number, number] } // wolny ciężar = maszyna × współczynnik (od, do)
  | { kind: 'pull' }; // wyciąg górny → podciąganie

const same = (to: string, r: number): Rule => ({ kind: 'ratio', to, m: [r, r], k: [r, r] });
const RULES: Record<string, Rule> = {
  leg_press: { kind: 'sled', base: 45, to: 'squat' }, leg_press_high: { kind: 'sled', base: 45, to: 'squat' },
  leg_press_one: { kind: 'sled', base: 45 }, calf_leg_press: { kind: 'sled', base: 45 },
  hack_squat: { kind: 'sled', base: 40, body: true, to: 'squat' }, hack_squat_reverse: { kind: 'sled', base: 40, body: true, to: 'squat' },
  chest_press_m: same('bench_bb', 1 / 1.46), shoulder_press_m: same('ohp', 1 / 1.56), curl_preacher_m: same('curl_preacher', 1 / 1.3),
  bench_smith: { kind: 'ratio', to: 'bench_bb', m: [1.03, 1.12], k: [1.28, 1.28] },
  squat_smith: { kind: 'ratio', to: 'squat', m: [0.98, 0.98], k: [0.93, 0.93] },
  lat_pulldown: { kind: 'pull' }, lat_pulldown_under: { kind: 'pull' }, lat_pulldown_close: { kind: 'pull' }, lat_pulldown_neutral: { kind: 'pull' }, lat_pulldown_m: { kind: 'pull' }
};

export interface Who { bw: number; sex: 'm' | 'k'; sleds?: Record<string, number> }
export const whoOf = (st: AppState): Who => ({ bw: st.profile.weight || 75, sex: st.profile.sex, sleds: st.settings.sleds });

/** Masa pustego wózka: własna albo typowa. undefined = ćwiczenie bez wózka. */
export function sledKg(ex: Exercise, who: Who): number | undefined {
  const r = RULES[ex.id];
  return r?.kind === 'sled' ? who.sleds?.[ex.id] ?? r.base : undefined;
}

/** Przysiady, wykroki i wejścia z wolnym ciężarem albo na Smithie: nogi dźwigają też ciało. */
export const liftsBody = (ex: Exercise) => ex.kind === 'weight' && ex.equip !== 'maszyna' && ex.equip !== 'wyciag' && /^(squat|lunge|bulgarian|step_up)/.test(ex.id);

/** Ile kilogramów naprawdę pokonują mięśnie w serii z ciężarem w (ćwiczenia kind 'weight'). */
export function movedLoad(ex: Exercise, w: number, who: Who): number {
  const r = RULES[ex.id];
  if (r?.kind === 'sled') return (w + sledKg(ex, who)! + (r.body ? LEGS_BODY * who.bw : 0)) * SLIDE;
  return liftsBody(ex) ? w + LEGS_BODY * who.bw : w;
}

/** Odpowiednik z wolnym ciężarem na tyle samo powtórzeń. Przy podciąganiu kg to dociążenie (minus = odciążenie). */
export interface Equivalent { to: string; lo: number; hi: number }
export function equivalent(ex: Exercise, w: number | undefined, who: Who): Equivalent | undefined {
  const r = RULES[ex.id];
  if (!r || !w || w <= 0) return undefined;
  if (r.kind === 'pull') { const v = w * (who.sex === 'k' ? 0.73 / 0.55 : 1.16 / 0.93) - who.bw; return { to: 'pullup', lo: v, hi: v }; }
  if (r.kind === 'ratio') { const [a, b] = who.sex === 'k' ? r.k : r.m; return { to: r.to, lo: w * a, hi: w * b }; }
  if (!r.to) return undefined;
  const physics = Math.max(0, movedLoad(ex, w, who) - LEGS_BODY * who.bw);
  if (r.body) return { to: r.to, lo: physics, hi: physics };
  const measured = 0.354 * w + 2.235;
  return { to: r.to, lo: Math.min(physics, measured), hi: Math.max(physics, measured) };
}

const kg = (n: number) => String(Math.round(n));
const TO_NAME: Record<string, string> = { squat: 'przysiad ze sztangą', bench_bb: 'wyciskanie leżąc ze sztangą', ohp: 'wyciskanie nad głowę ze sztangą', curl_preacher: 'modlitewnik ze sztangą' };
/** Np. „przysiad ze sztangą: ok. 45–50 kg” albo „podciąganie z +12 kg”. */
export function equivalentText(ex: Exercise, w: number | undefined, who: Who): string {
  const e = equivalent(ex, w, who);
  if (!e) return '';
  const lo = Math.round(e.lo), hi = Math.round(e.hi);
  if (e.to === 'pullup') return lo === 0 ? 'podciąganie z samą masą ciała' : lo > 0 ? `podciąganie z ciężarem ok. +${lo} kg` : `podciąganie z odciążeniem ok. ${-lo} kg`;
  if (hi < 1) return 'przysiad bez ciężaru lub lżej';
  return `${TO_NAME[e.to]}: ok. ${lo === hi ? lo : lo + '–' + hi} kg`;
}

/** Wyjaśnienie przeliczenia do opisu ćwiczenia. Puste = nie ma czego wyjaśniać. */
export function machineNote(ex: Exercise, who: Who): string {
  const r = RULES[ex.id];
  if (ex.kind !== 'weight') return '';
  if (r?.kind === 'sled') {
    const s = `Wózek jedzie po skosie, więc nogi czują ok. 70% ciężaru. Liczymy: (talerze + wózek ${kg(sledKg(ex, who)!)} kg${r.body ? ` + ${kg(LEGS_BODY * who.bw)} kg ciała` : ''}) × 0,7.`;
    if (!r.to) return s;
    return s + ` W przysiadzie dźwigasz sztangę i ok. 88% masy ciała (${kg(LEGS_BODY * who.bw)} kg), więc tę część odejmujemy.` +
      (r.body ? ' To górna granica, bo oparcie trzyma plecy.' : ' Zakres, bo w badaniu na 60 mężczyznach przysiad wychodził inaczej niż z samego wzoru.');
  }
  if (r?.kind === 'pull') return `Na wyciągu siedzisz i ciągniesz sam ciężar, a w podciąganiu całe ciało. W badaniu maks podciągania razem z masą ciała był o ok. ${who.sex === 'k' ? 33 : 25}% wyższy niż na wyciągu, a od wyniku odejmujemy Twoje ${kg(who.bw)} kg.`;
  if (r?.kind === 'ratio' && ex.equip === 'maszyna') return `Maszyna prowadzi ruch i trzyma tor, więc idzie na niej więcej. W badaniu maks był o ${kg((1 / r.m[0] - 1) * 100)}% wyższy niż ze sztangą. Mierzono maszyny na talerze, na innych różnica może być inna. Wpisuj ciężar z obu stron razem.`;
  if (ex.equip === 'smith') return 'Prowadnice trzymają tor, ale ciężar dźwigasz cały, więc wynik jest bliski sztandze.' + (liftsBody(ex) ? ` Nogi dźwigają też ok. ${kg(LEGS_BODY * who.bw)} kg ciała.` : '');
  if (ex.equip === 'maszyna') return 'Tej maszyny nie da się uczciwie przeliczyć na wolny ciężar, bo każdy model ma inną dźwignię. Porównuj ją tylko z nią samą.';
  return liftsBody(ex) ? `Nogi dźwigają ten ciężar i ok. 88% masy ciała (${kg(LEGS_BODY * who.bw)} kg).` : '';
}
