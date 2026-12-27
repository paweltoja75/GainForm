// Stopnie za poziom. Kolejność jak w Wojsku Polskim (art. 135 ustawy o obronie Ojczyzny), progi i ksywy są nasze.
// Dystynkcje rysuje src/ui/RankBadge.tsx.
export interface Insignia { bars?: number; chevrons?: number; stars?: number; braid?: boolean; batons?: boolean }
export interface Rank { lvl: number; name: string; nick: string; line: string; corps: Corps; ins: Insignia }
export type Corps = 'szeregowi' | 'podoficerowie' | 'oficerowie' | 'generalowie';
export const CORPS: [Corps, string][] = [['szeregowi', 'Szeregowi'], ['podoficerowie', 'Podoficerowie'], ['oficerowie', 'Oficerowie'], ['generalowie', 'Generałowie i marszałek']];

const r = (lvl: number, corps: Corps, name: string, nick: string, line: string, ins: Insignia): Rank => ({ lvl, corps, name, nick, line, ins });
export const RANKS: Rank[] = [
  r(1, 'szeregowi', 'Szeregowy', 'Świeżak', 'Każdy generał kiedyś pierwszy raz szukał szatni.', {}),
  r(2, 'szeregowi', 'Starszy szeregowy', 'Rozgrzany', 'Pierwszy trening już Cię nie zabił.', { bars: 1 }),
  r(3, 'szeregowi', 'Starszy szeregowy specjalista', 'Zajawkowicz', 'Wiesz, gdzie leżą hantle, i po nie wracasz.', { bars: 1, stars: 1 }),
  r(4, 'podoficerowie', 'Kapral', 'Bywalec', 'Recepcja zna Cię z widzenia.', { bars: 2 }),
  r(6, 'podoficerowie', 'Starszy kapral', 'Zaprawiony', 'Zakwasy to już tylko poniedziałek.', { bars: 3 }),
  r(8, 'podoficerowie', 'Plutonowy', 'Twardziel', 'Koszulki zaczynają się robić ciasne.', { bars: 4 }),
  r(10, 'podoficerowie', 'Sierżant', 'Byczek', 'Ludzie pytają, ile Ci jeszcze serii zostało. Grzecznie.', { chevrons: 1 }),
  r(12, 'podoficerowie', 'Starszy sierżant', 'Dzik', 'Sztanga widzi Cię i wzdycha.', { chevrons: 2 }),
  r(14, 'podoficerowie', 'Młodszy chorąży', 'Żelazny', 'Wymówki przestały do Ciebie dzwonić.', { chevrons: 1, stars: 1 }),
  r(16, 'podoficerowie', 'Chorąży', 'Kafar', 'Meble w rodzinie nosisz Ty.', { chevrons: 1, stars: 2 }),
  r(18, 'podoficerowie', 'Starszy chorąży', 'Rzeźnik', 'Rozgrzewasz się tym, czym inni kończą.', { chevrons: 1, stars: 3 }),
  r(20, 'podoficerowie', 'Starszy chorąży sztabowy', 'Koks', 'Oficjalnie wykokszony. Słoiki otwierasz wzrokiem.', { chevrons: 1, stars: 4 }),
  r(22, 'oficerowie', 'Podporucznik', 'Maszyna', 'Działasz na białko i upór.', { stars: 2 }),
  r(25, 'oficerowie', 'Porucznik', 'Taran', 'Drzwi „ciągnij” też się otwierają, jak pchasz.', { stars: 3 }),
  r(28, 'oficerowie', 'Kapitan', 'Bestia', 'Ktoś na siłowni trenuje, żeby wyglądać jak Ty.', { stars: 4 }),
  r(31, 'oficerowie', 'Major', 'Potwór', 'Talerze kończą się szybciej niż siły.', { bars: 2, stars: 1 }),
  r(34, 'oficerowie', 'Podpułkownik', 'Kolos', 'Zasłaniasz lustro całej siłowni.', { bars: 2, stars: 2 }),
  r(37, 'oficerowie', 'Pułkownik', 'Tytan', 'Grawitacja pyta Cię o zgodę.', { bars: 2, stars: 3 }),
  r(40, 'generalowie', 'Generał brygady', 'Kozak nad kozaki', 'Od dziś to Ty dajesz rozkazy ciężarom.', { braid: true, stars: 1 }),
  r(44, 'generalowie', 'Generał dywizji', 'Nie do zdarcia', 'Lata pracy widać z drugiego końca ulicy.', { braid: true, stars: 2 }),
  r(48, 'generalowie', 'Generał broni', 'Półbóg', 'Twoja rozgrzewka to czyjś cel na rok.', { braid: true, stars: 3 }),
  r(52, 'generalowie', 'Generał', 'Zajebisty i tyle', 'Tu już nie ma czego dodawać.', { braid: true, stars: 4 }),
  r(60, 'generalowie', 'Marszałek Polski', 'Żywa legenda', 'Najwyższy stopień. Na baczność staje nawet sztanga.', { braid: true, batons: true })
];
export const rankIndex = (level: number) => RANKS.filter(x => level >= x.lvl).length - 1;
export const rankFor = (level: number) => RANKS[Math.max(0, rankIndex(level))];
