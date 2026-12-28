// Motywy aplikacji. Proste zmieniają kolor akcentu (ligi sezonu), pełne także tło, czcionkę nagłówków i kształt kart (src/themes.css).
// Każdy pełny motyw odblokowuje inna mechanika, pasująca do jego klimatu. Raz odblokowany zostaje na zawsze (game.themes).
import { SystemBars, SystemBarsStyle } from '@capacitor/core';
import type { AppState } from '../types';
import type { Stats } from './stats';
import { HARD_KG, HARD_SETS } from './stats';
import { isNative } from '../native';

export interface Theme {
  id: string; name: string; full?: boolean; light?: boolean;
  how: string;      // co zrobić
  why: string;      // skąd ten pomysł
  unit: string; goal: number; value: (s: Stats) => number;
  rare: 1 | 2 | 3 | 4 | 5;
  fx?: Fx;            // ruch w tle (src/ui/ThemeFx.tsx)
  hint?: string;      // ukryty motyw: do odblokowania widać tylko tę wskazówkę
  stages?: number[];  // ewoluujący motyw: progi kolejnych wersji tła, pierwszy to odblokowanie
  stageNames?: string[];
  event?: boolean;    // motyw za otwarcie aplikacji w święto; daty: src/logic/events.ts, id takie samo
}
export type Fx = 'bubble' | 'ember' | 'lava' | 'glow' | 'star' | 'snow' | 'petal' | 'leaf' | 'feather' | 'rain' | 'storm' | 'aurora';
export const RARITY = ['', 'Zwykły', 'Rzadki', 'Epicki', 'Legendarny', 'Mityczny'];
const league = (id: string, name: string, tier: string, goal: number, rare: Theme['rare']): Theme => ({ id, rare, name, how: `Zdobądź ligę ${tier} w dowolnym sezonie`, why: 'Kolor za ligę sezonu.', unit: 'XP w miesiącu', goal, value: s => s.bestSeason });
const event = (id: string, name: string, why: string, fx?: Fx): Theme => ({ id, rare: 3, name, fx, full: true, event: true, how: 'Otwórz aplikację w tym dniu', why, unit: '', goal: 1, value: s => s.events[id] ? 1 : 0 });

export const THEMES: Theme[] = [
  { id: 'classic', name: 'GainForm', rare: 1, how: 'Zawsze dostępny', why: 'Oryginalny wygląd aplikacji.', unit: '', goal: 0, value: () => 0 },
  { id: 'krew', name: 'Krwawy', rare: 2, full: true, how: `Zrób 10 mocnych treningów (co najmniej ${HARD_SETS} serii roboczych albo ${HARD_KG / 1000} t)`, why: 'Krew, pot i ciężary. Tylko dla tych, którzy cisną do końca.', unit: 'mocnych treningów', goal: 10, value: s => s.hard },
  { id: 'woda', name: 'Woda', rare: 1, fx: 'bubble', full: true, how: 'Wypij cel wody przez 21 dni', why: 'Krople na szkle dla kogoś, kto pilnuje nawodnienia.', unit: 'dni', goal: 21, value: s => s.waterDays },
  { id: 'deszcz', name: 'Deszczowy', rare: 2, fx: 'rain', full: true, how: 'Zrób 5 treningów w deszczowy dzień', why: 'Leje, a Ty i tak idziesz. Deszcz zaznaczysz po treningu.', unit: 'treningów', goal: 5, value: s => s.tags.rain },
  { id: 'ponury', name: 'Ponury', rare: 2, full: true, how: 'Zrób 7 treningów w słabszy dzień', why: 'Szaro i ciężko, ale promień się przebija, bo mimo wszystko idziesz. Słabszy dzień włączysz przed treningiem albo zaznaczysz po nim.', unit: 'treningów', goal: 7, value: s => s.tags.weak },
  { id: 'ocean', name: 'Głębia', rare: 2, fx: 'bubble', full: true, how: 'Medytuj lub oddychaj łącznie 150 minut', why: 'Pod powierzchnią jest cisza, tak jak w głowie po medytacji.', unit: 'min', goal: 150, value: s => s.tool.meditate + s.tool.breath },
  { id: 'graffiti', name: 'Graffiti', rare: 1, full: true, how: 'Wykonaj 30 różnych ćwiczeń', why: 'Kolorowy mur za różnorodność.', unit: 'ćwiczeń', goal: 30, value: s => s.exercises },
  { id: 'neon', name: 'Cyberpunk', rare: 2, fx: 'rain', full: true, how: 'Pobij 25 rekordów', why: 'Każdy rekord to ulepszenie Twojej wersji.', unit: 'rekordów', goal: 25, value: s => s.prs },
  { id: 'kosmos', name: 'Kosmos', rare: 3, fx: 'star', full: true, how: 'Zrób 384 400 kroków', why: 'Tyle kilometrów dzieli Ziemię od Księżyca. Jeden krok za każdy.', unit: 'kroków', goal: 384400, value: s => s.steps },
  { id: 'mrok', name: 'Mroczny', rare: 1, full: true, how: 'Prześpij 21 nocy po co najmniej 7 godzin', why: 'Noc należy do tych, którzy się wysypiają.', unit: 'nocy', goal: 21, value: s => s.sleepNights },
  { id: 'perla', name: 'Perłowa biel', rare: 3, fx: 'star', full: true, light: true, how: 'Zrób komplet zadań dnia przez 14 dni', why: 'Perła rośnie warstwa po warstwie, dzień po dniu. Jasny motyw.', unit: 'dni', goal: 14, value: s => s.questDays },
  { id: 'retro', name: 'Retro 80', rare: 2, fx: 'star', full: true, how: 'Spędź 300 minut w skupieniu z minutnikiem', why: 'Długa, równa jazda w stronę zachodu słońca.', unit: 'min', goal: 300, value: s => s.tool.focus },
  { id: 'dzungla', name: 'Dżungla', rare: 2, fx: 'glow', full: true, how: 'Zrób 300 podciągnięć', why: 'W dżungli przetrwa ten, kto umie się wspinać.', unit: 'powtórzeń', goal: 300, value: s => s.pullReps },
  { id: 'wulkan', name: 'Wulkan', rare: 3, fx: 'lava', full: true, how: 'Podnieś łącznie 100 ton', why: 'Pod takim ciężarem pęka skała.', unit: 't', goal: 100, value: s => s.tonnage / 1000 },
  { id: 'zelazo', name: 'Żelazo', rare: 4, full: true, how: 'Suma 1RM (przysiad, wyciskanie, martwy ciąg): 350 kg', why: 'Ryflowana blacha dla prawdziwej siły.', unit: 'kg', goal: 350, value: s => s.big3 },
  { id: 'pergamin', name: 'Pergamin', rare: 1, full: true, light: true, how: 'Pisz w dzienniku przez 14 dni', why: 'Stara mapa dla kronikarza własnej drogi. Jasny motyw.', unit: 'dni', goal: 14, value: s => s.journalDays },
  { id: 'sakura', name: 'Sakura', rare: 2, fx: 'petal', full: true, how: 'Rozciągaj się łącznie 120 minut', why: 'Gałąź, która się ugina, nie pęka.', unit: 'min', goal: 120, value: s => s.tool.stretch },
  { id: 'holo', name: 'Hologram', rare: 5, fx: 'star', full: true, how: 'Utrzymaj serię 100 dni w planie', why: '100 dni bez wymówek.', unit: 'dni', goal: 100, value: s => s.bestStreak },
  { id: 'niewazkosc', name: 'Stan nieważkości', rare: 3, fx: 'star', full: true, how: 'Zrób 100 serii z masą własnego ciała', why: 'Kalistenika, czyli walka z grawitacją. Ten motyw ewoluuje razem z Tobą: z każdym progiem przybywa kosmosu.', unit: 'serii', goal: 100, value: s => s.bwSets, stages: [100, 250, 500, 1000], stageNames: ['Gwiazdy', 'Orbita', 'Mgławica', 'Galaktyka'] },
  { id: 'gladiator', name: 'Gladiator', rare: 2, fx: 'ember', full: true, how: 'Zrób 20 treningów z przysiadem, wyciskaniem, martwym ciągiem lub OHP ze sztangą', why: 'Arena jest dla tych, którzy stają do głównych bojów.', unit: 'treningów', goal: 20, value: s => s.bigDays },
  { id: 'szczyt', name: 'Szczyt', rare: 3, fx: 'star', full: true, how: 'Osiągnij 15 poziom', why: 'Każdy poziom to kolejny obóz na drodze. Flaga już czeka.', unit: 'LV', goal: 15, value: s => s.level },
  { id: 'poligon', name: 'Poligon', rare: 2, fx: 'rain', full: true, how: 'Osiągnij 4 poziom (w Wojsku Polskim: Kapral)', why: 'Błoto, siatka maskująca i pierwsza prawdziwa zaprawa.', unit: 'LV', goal: 4, value: s => s.level },
  { id: 'komandos', name: 'Komandos', rare: 3, full: true, how: 'Osiągnij 10 poziom (w Wojsku Polskim: Sierżant)', why: 'Noc, noktowizor i cisza. Robota zrobiona, zanim ktoś się obudzi.', unit: 'LV', goal: 10, value: s => s.level },
  { id: 'pancerny', name: 'Pancerny', rare: 3, fx: 'ember', full: true, how: 'Osiągnij 20 poziom (w Wojsku Polskim: Starszy chorąży sztabowy)', why: 'Kilkadziesiąt ton stali, które jedzie prosto przed siebie. Jak Ty.', unit: 'LV', goal: 20, value: s => s.level },
  { id: 'mysliwiec', name: 'Myśliwiec', rare: 4, full: true, how: 'Osiągnij 28 poziom (w Wojsku Polskim: Kapitan)', why: 'Dopalacz włączony, bariera dźwięku została z tyłu.', unit: 'LV', goal: 28, value: s => s.level },
  { id: 'general', name: 'Sztab generalny', rare: 5, fx: 'star', full: true, how: 'Osiągnij 40 poziom (w Wojsku Polskim: Generał brygady)', why: 'Złoto na pagonach. Od teraz Ty rozdajesz rozkazy.', unit: 'LV', goal: 40, value: s => s.level },
  { id: 'marszalek', name: 'Marszałek', rare: 5, fx: 'ember', full: true, how: 'Osiągnij 60 poziom (w Wojsku Polskim: Marszałek Polski)', why: 'Najwyższy stopień i motyw, który mają tylko najwytrwalsi.', unit: 'LV', goal: 60, value: s => s.level },
  { id: 'faraon', name: 'Faraon', rare: 3, fx: 'star', full: true, how: 'Zrób 1000 serii', why: 'Piramidę buduje się kamień po kamieniu, a formę seria po serii.', unit: 'serii', goal: 1000, value: s => s.sets },
  { id: 'steampunk', name: 'Steampunk', rare: 3, fx: 'ember', full: true, how: 'Trenuj łącznie 50 godzin', why: 'Tryby, miedź i zegar, który liczy każdą godzinę treningu.', unit: 'godz.', goal: 50, value: s => s.minutes / 60 },
  { id: 'aurora', name: 'Zorza', rare: 3, fx: 'aurora', full: true, how: 'Zalicz 8 tygodni z pełnym planem', why: 'Zorzę widzi ten, kto wychodzi regularnie.', unit: 'tyg.', goal: 8, value: s => s.perfectWeeks },
  { id: 'samuraj', name: 'Samuraj', rare: 3, fx: 'petal', full: true, how: 'Wykonaj 20 misji tygodnia', why: 'Droga wojownika to wypełnianie zadań, jedno po drugim.', unit: 'misji', goal: 20, value: s => s.missions },
  { id: 'burza', name: 'Burza', rare: 2, fx: 'storm', full: true, how: 'Trenuj w 6 różnych miesiącach', why: 'Burze przychodzą i odchodzą, a Ty dalej stoisz.', unit: 'mies.', goal: 6, value: s => s.months },
  { id: 'mroz', name: 'Mróz', rare: 2, fx: 'snow', full: true, how: 'Zrób 5 treningów w mroźny dzień', why: 'Szron na szybie i Ty w drodze na siłownię. Mróz zaznaczysz po treningu.', unit: 'treningów', goal: 5, value: s => s.tags.frost },
  { id: 'jesien', name: 'Jesień', rare: 2, fx: 'leaf', full: true, how: 'Zrób 15 treningów jesienią (od września do listopada)', why: 'Sezonowy. Liczą się wszystkie jesienie, więc nic nie przepada.', unit: 'treningów', goal: 15, value: s => s.autumn },
  { id: 'zen', name: 'Ogród zen', rare: 1, fx: 'leaf', full: true, light: true, how: 'Medytuj lub oddychaj 7 dni z rzędu', why: 'Bambus, piasek i kamienie dla spokojnej głowy. Jasny motyw.', unit: 'dni z rzędu', goal: 7, value: s => s.calmRun },
  { id: 'otchlan', name: 'Otchłań', rare: 2, fx: 'glow', full: true, how: 'Prześpij 7 nocy z rzędu po co najmniej 7 godzin', why: 'Głęboki sen, a w nim świecące meduzy.', unit: 'nocy z rzędu', goal: 7, value: s => s.sleepRun },
  { id: 'katedra', name: 'Katedra', rare: 3, fx: 'ember', full: true, how: 'Zjedz cel białka przez 30 dni', why: 'Katedra rośnie cegła po cegle. Białko to Twoje cegły.', unit: 'dni', goal: 30, value: s => s.proteinDays },
  { id: 'predkosc', name: 'Prędkość', rare: 2, full: true, how: 'Zrób 42 km cardio', why: 'Dystans maratonu, w tylu ratach, w ilu chcesz.', unit: 'km', goal: 42, value: s => s.cardioKm },
  { id: 'niebo', name: 'Skrzydła', rare: 4, fx: 'feather', full: true, light: true, how: 'Zrób 10 muscle-upów', why: 'Nad drążkiem zaczyna się niebo. Jasny motyw.', unit: 'powtórzeń', goal: 10, value: s => s.muscleUps },
  { id: 'krol', name: 'Królewski', rare: 4, fx: 'star', full: true, how: 'Miej 25 odznak na poziomie złota', why: 'Korona dla kolekcjonera.', unit: 'złotych odznak', goal: 25, value: s => s.gold },
  { id: 'diament', name: 'Diament', rare: 4, fx: 'star', full: true, how: 'Miej 5 odznak na poziomie diamentu', why: 'Diament powstaje pod ciśnieniem i nie w jeden dzień.', unit: 'diamentowych odznak', goal: 5, value: s => s.diamond },
  { id: 'smok', name: 'Dusza smoka', rare: 5, fx: 'ember', full: true, hint: 'Budzi się, gdy ktoś staje się legendą.', how: 'Zdobądź pierwszą odznakę na poziomie legendy', why: 'Smok otworzył oko, bo wreszcie jest na kogo patrzeć.', unit: 'legenda', goal: 1, value: s => s.legend },
  { id: 'dziura', name: 'Czarna dziura', rare: 5, fx: 'star', full: true, hint: 'Gdy zbierzesz dość masy, ugnie się nawet światło.', how: 'Podnieś łącznie 500 ton', why: 'Tyle masy zagina czasoprzestrzeń.', unit: 't', goal: 500, value: s => s.tonnage / 1000 },
  { id: 'kod', name: 'Kod źródłowy', rare: 5, fx: 'rain', full: true, hint: 'Na odpowiednim poziomie zobaczysz, z czego to wszystko jest zrobione.', how: 'Osiągnij 30 poziom', why: 'Widzisz już, jak działa ten system.', unit: 'LV', goal: 30, value: s => s.level },
  { id: 'cyborg', name: 'Cyborg', rare: 2, fx: 'ember', full: true, how: 'Zważ się w 30 różnych dniach', why: 'Maszyna zna swoje parametry co do dziesiątej części.', unit: 'dni', goal: 30, value: s => s.weighIns },
  { id: 'ulica', name: 'Ulica', rare: 2, full: true, how: 'Zrób 200 dipów', why: 'Poręcze, dachy i miasto nocą. Siłownia jest wszędzie.', unit: 'powtórzeń', goal: 200, value: s => s.dipReps },
  { id: 'ninja', name: 'Cień', rare: 2, full: true, how: 'Zrób 10 treningów przed 7 rano albo po 22', why: 'Trenujesz, kiedy nikt nie patrzy.', unit: 'treningów', goal: 10, value: s => s.early + s.night },
  { id: 'krysztal', name: 'Kryształ', rare: 3, fx: 'glow', full: true, how: 'Wypij cel wody 14 dni z rzędu', why: 'Kryształy rosną tam, gdzie woda płynie bez przerwy.', unit: 'dni z rzędu', goal: 14, value: s => s.waterRun },
  { id: 'las', name: 'Nocny las', rare: 2, fx: 'glow', full: true, how: 'Zrób 30 dodatkowych zadań', why: 'Poza ścieżką dzieje się najwięcej.', unit: 'zadań', goal: 30, value: s => s.extras },
  { id: 'pustynia', name: 'Pustynia', rare: 2, full: true, how: 'Zrób 5 treningów w upał', why: 'Żar z nieba, a Ty dalej idziesz. Upał zaznaczysz po treningu.', unit: 'treningów', goal: 5, value: s => s.tags.heat },
  { id: 'ksiezyc', name: 'Srebrny księżyc', rare: 3, fx: 'star', full: true, how: 'Prześpij 60 nocy po co najmniej 7 godzin', why: 'Dwa pełne obiegi Księżyca dobrego snu.', unit: 'nocy', goal: 60, value: s => s.sleepNights },
  { id: 'bestia', name: 'Bestia', rare: 3, fx: 'ember', full: true, how: 'Zrób 50 serii do upadku', why: 'Łańcuchy trzymają do czasu.', unit: 'serii', goal: 50, value: s => s.failure },
  { id: 'arcade', name: 'Salon gier', rare: 1, full: true, how: 'Dodaj znajomego do ligi', why: 'Najlepiej gra się we dwóch.', unit: 'znajomy', goal: 1, value: s => s.friends },
  { id: 'nnn', name: 'Wola ze stali', rare: 5, full: true, how: 'Wygraj No Nut November', why: 'Łańcuch i kłódka. Kto przetrwa listopad, ten ma klucz.', unit: 'listopad', goal: 1, value: s => s.nnn },
  event('sylwester', 'Sylwester', 'Szampan i złote iskry na koniec dobrego roku.', 'star'),
  event('nowyrok', 'Nowy Rok', 'Pierwszy dzień roku i już jesteś.', 'star'),
  event('krolowie', 'Trzej Królowie', 'Za gwiazdą, przez pustynię, do celu.', 'star'),
  event('walentynki', 'Walentynki', 'Serce to też mięsień.', 'ember'),
  event('paczek', 'Tłusty czwartek', 'Pączek z lukrem. Raz w roku kalorie się nie liczą.'),
  event('kobiety', 'Dzień Kobiet', 'Dla wszystkich silnych kobiet.', 'petal'),
  event('mezczyzn', 'Dzień Mężczyzn', 'Skóra, stal i ciężar.'),
  event('patryk', 'Dzień św. Patryka', 'Szczęście sprzyja tym, którzy przychodzą.', 'glow'),
  event('wiosna', 'Pierwszy dzień wiosny', 'Wszystko rusza od nowa.', 'petal'),
  event('prima', 'Prima aprilis', 'To nie żart, motyw jest Twój.', 'ember'),
  event('wielkanoc', 'Wielkanoc', 'Świąteczny stół, a potem trening.', 'petal'),
  event('maj3', '3 maja', 'Święto Konstytucji, biało-czerwona na wietrze.'),
  event('matki', 'Dzień Matki', 'Zadzwoń do mamy.', 'petal'),
  event('dziecko', 'Dzień Dziecka', 'Balony i zero powagi.'),
  event('lato', 'Początek lata', 'Plaża, palmy i forma, na którą był czas cały rok.'),
  event('halloween', 'Halloween', 'Strasznie dobra forma.', 'ember'),
  event('listopad11', '11 listopada', 'Święto Niepodległości i orzeł w koronie.', 'ember'),
  event('dziekczynienie', 'Święto Dziękczynienia', 'Pełny stół i wdzięczność za zdrowie.', 'leaf'),
  event('mikolajki', 'Mikołajki', 'Za rok uczciwego treningu należy się prezent.', 'snow'),
  event('babcia', 'Dzień Babci i Dziadka', 'Szarlotka, herbata i ktoś, kto zawsze powie, że za mało jesz.', 'ember'),
  event('pizza', 'Dzień Pizzy', 'Ogień, ser i zero wyrzutów sumienia.', 'ember'),
  event('smigus', 'Śmigus-dyngus', 'Lany poniedziałek. Dziś nikt nie wychodzi suchy.', 'bubble'),
  event('kupala', 'Noc Kupały', 'Ogniska, wianki i najkrótsza noc w roku.', 'ember'),
  event('ojciec', 'Dzień Ojca', 'Warsztat, stal i dobre rady.'),
  event('pies', 'Dzień Psa', 'Najlepszy partner treningowy: nigdy nie odwołuje spaceru.'),
  event('przyjazn', 'Dzień Przyjaźni', 'Ktoś musi asekurować na ławce.', 'ember'),
  event('wojsko', 'Święto Wojska Polskiego', 'Myśliwce nad głową i dyscyplina ponad motywację.'),
  event('chlopak', 'Dzień Chłopaka', 'Rękawice wiszą, ale tylko na chwilę.'),
  event('kawa', 'Dzień Kawy', 'Najstarsza przedtreningówka świata.'),
  event('andrzejki', 'Andrzejki', 'Wosk, klucz i odrobina magii.', 'ember'),
  event('barborka', 'Barbórka', 'Dla tych, którzy wiedzą, co znaczy ciężka robota.'),
  event('swieta', 'Boże Narodzenie', 'Choinka, śnieg i chwila spokoju.', 'snow'),
  league('stal', 'Stal', 'Srebro', 800, 1), league('zloto', 'Złoto', 'Złoto', 1800, 2), league('lod', 'Lód', 'Platyna', 3200, 3), league('ametyst', 'Ametyst', 'Diament', 5000, 4)
];
export const themeById = (id?: string) => THEMES.find(t => t.id === id) || THEMES[0];
export const themePct = (t: Theme, s: Stats) => t.goal ? Math.min(1, t.value(s) / t.goal) : 1;

/** Etap ewolucji: 1, 2, 3… (0, gdy motyw nie ewoluuje). */
export const themeStage = (t: Theme, s: Stats) => t.stages ? Math.max(1, t.stages.filter(x => t.value(s) >= x).length) : 0;

/** Motywy, o których aplikacja już wie. Przed tą wersją „Krew” dawał poziom 10, a wybrany motyw i kolory lig nie wymagają ponownego ogłaszania. */
export function knownThemes(st: AppState, s: Stats): string[] {
  if (st.game.themes) return st.game.themes;
  return THEMES.filter(t => t.id === 'classic' || t.id === st.settings.theme || (!t.full && themePct(t, s) >= 1) || (t.id === 'krew' && s.level >= 10)).map(t => t.id);
}
export const freshThemes = (st: AppState, s: Stats) => { const k = knownThemes(st, s); return THEMES.filter(t => !k.includes(t.id) && themePct(t, s) >= 1); };
export const ownedThemes = (st: AppState, s: Stats) => new Set([...knownThemes(st, s), ...freshThemes(st, s).map(t => t.id)]);

let preview = 0, worn = 0;
function paint(id?: string, stage = worn) {
  const t = themeById(id), d = document.documentElement.dataset;
  if (t.id === 'classic') delete d.theme; else d.theme = t.id;
  if (t.stages) d.stage = String(stage || 1); else delete d.stage;
  if (t.full) d.look = 'full'; else delete d.look;
  if (t.light) d.tone = 'light'; else delete d.tone;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', getComputedStyle(document.documentElement).getPropertyValue('--bg').trim() || '#0b0b0c');
  // Na jasnym motywie zegar i bateria telefonu muszą być ciemne.
  if (isNative()) SystemBars.setStyle({ style: t.light ? SystemBarsStyle.Light : SystemBarsStyle.Dark }).catch(() => { /* starszy system */ });
}
/** Bez podanego etapu zostaje ten, który już widać. */
export function applyTheme(id?: string, stage = worn) { clearTimeout(preview); preview = 0; worn = stage; paint(id); }
/** Pokazuje motyw na chwilę, a potem wraca do wybranego. */
export function previewTheme(id: string, back: () => string | undefined, done: () => void, ms = 12000) {
  clearTimeout(preview); paint(id, themeById(id).stages?.length);
  preview = window.setTimeout(() => { preview = 0; paint(back()); done(); }, ms);
}
