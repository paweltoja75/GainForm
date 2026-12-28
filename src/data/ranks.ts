// Rangi za poziom. Każda ścieżka ma własne nazwy i odznaki, a XP i progi poziomów są wspólne, więc ścieżkę można zmieniać do woli.
// Wojsko Polskie: art. 135 ustawy o obronie Ojczyzny. US Army: army.mil/ranks. Ścieżki historyczne to prawdziwe tytuły w uproszczonej kolejności.
// Dystynkcje wojskowe rysuje src/ui/RankBadge.tsx, reszta to zdjęcia z src/assets/ranks (scripts/theme-art).
export interface Insignia { bars?: number; chevrons?: number; stars?: number; braid?: boolean; batons?: boolean }
/** Dystynkcje US Army: belki w górę i łuki w dół, a u oficerów metalowe znaki. */
export interface UsInsignia { up?: number; down?: number; mark?: 'diamond' | 'star' | 'wreath' | 'eagle'; spec?: boolean; squares?: number; bar?: number; leaf?: boolean; eagle?: boolean; stars?: number; gold?: boolean }
export type PathId = 'pl' | 'us' | 'rzym' | 'wiking' | 'samuraj' | 'rycerz' | 'silownia';
export interface Rank { lvl: number; name: string; nick: string; line: string; group?: string; ins?: Insignia; us?: UsInsignia; img?: string; over?: number }
export interface RankPath { id: PathId; name: string; icon: string; about: string; ranks: Rank[] }

const r = (lvl: number, group: string, name: string, nick: string, line: string, ins: Insignia): Rank => ({ lvl, group, name, nick, line, ins });
const u = (lvl: number, group: string, name: string, nick: string, us: UsInsignia): Rank => ({ lvl, group, name, nick, line: lineAt(lvl), us });
const p = (lvl: number, name: string, nick: string): Rank => ({ lvl, name, nick, line: lineAt(lvl) });
const PL: Rank[] = [
    r(1, 'Szeregowi', 'Szeregowy', 'Świeżak', 'Każdy generał kiedyś pierwszy raz szukał szatni.', {}),
    r(2, 'Szeregowi', 'Starszy szeregowy', 'Rozgrzany', 'Pierwszy trening już Cię nie zabił.', { bars: 1 }),
    r(3, 'Szeregowi', 'Starszy szeregowy specjalista', 'Zajawkowicz', 'Wiesz, gdzie leżą hantle, i po nie wracasz.', { bars: 1, stars: 1 }),
    r(4, 'Podoficerowie', 'Kapral', 'Bywalec', 'Recepcja zna Cię z widzenia.', { bars: 2 }),
    r(6, 'Podoficerowie', 'Starszy kapral', 'Zaprawiony', 'Zakwasy to już tylko poniedziałek.', { bars: 3 }),
    r(8, 'Podoficerowie', 'Plutonowy', 'Twardziel', 'Koszulki zaczynają się robić ciasne.', { bars: 4 }),
    r(10, 'Podoficerowie', 'Sierżant', 'Byczek', 'Ludzie pytają, ile Ci jeszcze serii zostało. Grzecznie.', { chevrons: 1 }),
    r(12, 'Podoficerowie', 'Starszy sierżant', 'Dzik', 'Sztanga widzi Cię i wzdycha.', { chevrons: 2 }),
    r(14, 'Podoficerowie', 'Młodszy chorąży', 'Żelazny', 'Wymówki przestały do Ciebie dzwonić.', { chevrons: 1, stars: 1 }),
    r(16, 'Podoficerowie', 'Chorąży', 'Kafar', 'Meble w rodzinie nosisz Ty.', { chevrons: 1, stars: 2 }),
    r(18, 'Podoficerowie', 'Starszy chorąży', 'Rzeźnik', 'Rozgrzewasz się tym, czym inni kończą.', { chevrons: 1, stars: 3 }),
    r(20, 'Podoficerowie', 'Starszy chorąży sztabowy', 'Koks', 'Oficjalnie wykokszony. Słoiki otwierasz wzrokiem.', { chevrons: 1, stars: 4 }),
    r(22, 'Oficerowie', 'Podporucznik', 'Maszyna', 'Działasz na białko i upór.', { stars: 2 }),
    r(25, 'Oficerowie', 'Porucznik', 'Taran', 'Drzwi „ciągnij” też się otwierają, jak pchasz.', { stars: 3 }),
    r(28, 'Oficerowie', 'Kapitan', 'Bestia', 'Ktoś na siłowni trenuje, żeby wyglądać jak Ty.', { stars: 4 }),
    r(31, 'Oficerowie', 'Major', 'Potwór', 'Talerze kończą się szybciej niż siły.', { bars: 2, stars: 1 }),
    r(34, 'Oficerowie', 'Podpułkownik', 'Kolos', 'Zasłaniasz lustro całej siłowni.', { bars: 2, stars: 2 }),
    r(37, 'Oficerowie', 'Pułkownik', 'Tytan', 'Grawitacja pyta Cię o zgodę.', { bars: 2, stars: 3 }),
    r(40, 'Generałowie i marszałek', 'Generał brygady', 'Kozak nad kozaki', 'Od dziś to Ty dajesz rozkazy ciężarom.', { braid: true, stars: 1 }),
    r(44, 'Generałowie i marszałek', 'Generał dywizji', 'Nie do zdarcia', 'Lata pracy widać z drugiego końca ulicy.', { braid: true, stars: 2 }),
    r(48, 'Generałowie i marszałek', 'Generał broni', 'Półbóg', 'Twoja rozgrzewka to czyjś cel na rok.', { braid: true, stars: 3 }),
    r(52, 'Generałowie i marszałek', 'Generał', 'Zajebisty i tyle', 'Tu już nie ma czego dodawać.', { braid: true, stars: 4 }),
    r(60, 'Generałowie i marszałek', 'Marszałek Polski', 'Żywa legenda', 'Najwyższy stopień. Na baczność staje nawet sztanga.', { braid: true, batons: true })
];
/** Tekst na awans zależy od poziomu, więc jest wspólny dla ścieżek. */
const lineAt = (lvl: number) => PL.filter(x => lvl >= x.lvl).pop()!.line;
const pics = (id: PathId, ranks: Rank[]) => ranks.map((x, i) => ({ ...x, img: `${id}-${i + 1}` }));

export const PATHS: RankPath[] = [
  { id: 'pl', name: 'Wojsko Polskie', icon: '🇵🇱', about: 'Stopnie Wojska Polskiego.', ranks: PL },
  { id: 'us', name: 'US Army', icon: '🇺🇸', about: 'Stopnie armii Stanów Zjednoczonych.', ranks: [
    u(1, 'Szeregowi i podoficerowie', 'Private (PV1)', 'Szeregowy bez belki', {}),
    u(2, 'Szeregowi i podoficerowie', 'Private (PV2)', 'Szeregowy', { up: 1 }),
    u(3, 'Szeregowi i podoficerowie', 'Private First Class', 'Starszy szeregowy', { up: 1, down: 1 }),
    u(4, 'Szeregowi i podoficerowie', 'Specialist', 'Specjalista', { spec: true }),
    u(5, 'Szeregowi i podoficerowie', 'Corporal', 'Kapral', { up: 2 }),
    u(6, 'Szeregowi i podoficerowie', 'Sergeant', 'Sierżant', { up: 3 }),
    u(8, 'Szeregowi i podoficerowie', 'Staff Sergeant', 'Sierżant sztabowy', { up: 3, down: 1 }),
    u(10, 'Szeregowi i podoficerowie', 'Sergeant First Class', 'Sierżant pierwszej klasy', { up: 3, down: 2 }),
    u(12, 'Szeregowi i podoficerowie', 'Master Sergeant', 'Starszy sierżant', { up: 3, down: 3 }),
    u(13, 'Szeregowi i podoficerowie', 'First Sergeant', 'Szef kompanii', { up: 3, down: 3, mark: 'diamond' }),
    u(15, 'Szeregowi i podoficerowie', 'Sergeant Major', 'Starszy sierżant sztabowy', { up: 3, down: 3, mark: 'star' }),
    u(17, 'Szeregowi i podoficerowie', 'Command Sergeant Major', 'Główny podoficer dowództwa', { up: 3, down: 3, mark: 'wreath' }),
    u(19, 'Szeregowi i podoficerowie', 'Sergeant Major of the Army', 'Najwyższy podoficer armii', { up: 3, down: 3, mark: 'eagle' }),
    u(20, 'Chorążowie', 'Warrant Officer 1', 'Specjalista z patentem', { squares: 1 }),
    u(21, 'Chorążowie', 'Chief Warrant Officer 2', 'Chorąży drugiej klasy', { squares: 2 }),
    u(22, 'Chorążowie', 'Chief Warrant Officer 3', 'Chorąży trzeciej klasy', { squares: 3 }),
    u(24, 'Chorążowie', 'Chief Warrant Officer 4', 'Chorąży czwartej klasy', { squares: 4 }),
    u(26, 'Chorążowie', 'Chief Warrant Officer 5', 'Chorąży piątej klasy', { squares: 5 }),
    u(28, 'Oficerowie', 'Second Lieutenant', 'Podporucznik', { bar: 1, gold: true }),
    u(30, 'Oficerowie', 'First Lieutenant', 'Porucznik', { bar: 1 }),
    u(32, 'Oficerowie', 'Captain', 'Kapitan', { bar: 2 }),
    u(35, 'Oficerowie', 'Major', 'Major', { leaf: true, gold: true }),
    u(38, 'Oficerowie', 'Lieutenant Colonel', 'Podpułkownik', { leaf: true }),
    u(41, 'Oficerowie', 'Colonel', 'Pułkownik', { eagle: true }),
    u(44, 'Generałowie', 'Brigadier General', 'Generał z jedną gwiazdką', { stars: 1 }),
    u(47, 'Generałowie', 'Major General', 'Dwie gwiazdki', { stars: 2 }),
    u(50, 'Generałowie', 'Lieutenant General', 'Trzy gwiazdki', { stars: 3 }),
    u(54, 'Generałowie', 'General', 'Cztery gwiazdki', { stars: 4 }),
    u(60, 'Generałowie', 'General of the Army', 'Pięć gwiazdek, jak Eisenhower', { stars: 5 })
  ] },
  { id: 'silownia', name: 'Siłownia', icon: '🏋️', about: 'Bez munduru: od kanapowca do boga siłowni.', ranks: pics('silownia', [
    p(1, 'Kanapowiec', 'Jeszcze ciepłe miejsce na kanapie'),
    p(2, 'Nowy karnet', 'Klucz do szafki już masz'),
    p(3, 'Szejker w dłoni', 'Połowa sukcesu to sprzęt'),
    p(5, 'Łowca pompy', 'Lustro zaczyna Cię lubić'),
    p(7, 'Kurczak i ryż', 'Pięć razy dziennie'),
    p(9, 'Stały klient', 'Masz swoją szafkę'),
    p(11, 'Biała magnezja', 'Ślady na każdej sztandze'),
    p(13, 'Pełna sztanga', 'Robi się poważnie'),
    p(16, 'Byk', 'Kark szerszy od głowy'),
    p(19, 'Koks', 'Rękaw XL i dalej ciasno'),
    p(22, 'Rozrywacz koszulek', 'Szafa się poddała'),
    p(25, 'Goryl', 'Plecy zasłaniają wyjście'),
    p(28, 'Buldożer', 'Nie omijasz, przesuwasz'),
    p(32, 'Skała', 'Nic Cię nie rusza'),
    p(36, 'Niedźwiedź', 'Siła bez pośpiechu'),
    p(40, 'Rekin żelaza', 'Czuje talerze z kilometra'),
    p(45, 'Mutant', 'Lekarz prosi o autograf'),
    p(50, 'Cyborg', 'Części zamienne ze stali'),
    p(55, 'Olimpijczyk', 'Ogień się nie kończy'),
    p(60, 'Bóg siłowni', 'Pioruny w prawej, sztanga w lewej')
  ]) },
  { id: 'wiking', name: 'Wikingowie', icon: '🪓', about: 'Dawne nordyckie tytuły w uproszczonej kolejności, a na końcu trochę mitologii.', ranks: pics('wiking', [
    p(1, 'Thrall', 'Niewolnik kanapy'),
    p(2, 'Karl', 'Wolny człowiek'),
    p(4, 'Bóndi', 'Gospodarz z własnym toporem'),
    p(7, 'Drengr', 'Młody wojownik'),
    p(10, 'Víkingr', 'Rusza na wyprawę'),
    p(13, 'Himthiki', 'Je przy stole wodza'),
    p(17, 'Húskarl', 'Gwardzista wodza'),
    p(21, 'Berserkr', 'Szał bojowy'),
    p(25, 'Stýrimaðr', 'Sternik i dowódca łodzi'),
    p(30, 'Merkismaðr', 'Niesie sztandar'),
    p(35, 'Hersir', 'Wódz okręgu'),
    p(41, 'Jarl', 'Możny pan'),
    p(48, 'Konungr', 'Król'),
    p(54, 'Einherjar', 'Wybraniec Odyna'),
    p(60, 'Pan Valhalli', 'Bogowie robią Ci miejsce')
  ]) },
  { id: 'rzym', name: 'Legion rzymski', icon: '🏛️', about: 'Funkcje z rzymskich legionów w uproszczonej kolejności.', ranks: pics('rzym', [
    p(1, 'Tiro', 'Rekrut z drewnianym mieczem'),
    p(2, 'Miles', 'Legionista'),
    p(4, 'Discens', 'Uczy się fachu'),
    p(6, 'Immunis', 'Specjalista zwolniony z kopania rowów'),
    p(8, 'Decanus', 'Dowódca ośmiu z jednego namiotu'),
    p(10, 'Tesserarius', 'Dowódca warty'),
    p(13, 'Optio', 'Prawa ręka centuriona'),
    p(16, 'Signifer', 'Niesie znak centurii'),
    p(19, 'Aquilifer', 'Niesie orła legionu'),
    p(22, 'Centurion', 'Dowódca centurii'),
    p(26, 'Pilus prior', 'Dowódca kohorty'),
    p(30, 'Primus pilus', 'Pierwszy centurion legionu'),
    p(35, 'Praefectus castrorum', 'Prefekt obozu'),
    p(40, 'Tribunus laticlavius', 'Zastępca dowódcy legionu'),
    p(46, 'Legatus legionis', 'Dowódca legionu'),
    p(52, 'Dux', 'Wódz wielu wojsk'),
    p(60, 'Imperator', 'Rzym jest Twój')
  ]) },
  { id: 'samuraj', name: 'Samuraje', icon: '⛩️', about: 'Tytuły z dawnej Japonii w uproszczonej kolejności.', ranks: pics('samuraj', [
    p(1, 'Hōkōnin', 'Sługa'),
    p(2, 'Chūgen', 'Pomocnik samuraja'),
    p(4, 'Ashigaru', 'Piechur'),
    p(7, 'Ko-gashira', 'Dowódca małego oddziału'),
    p(10, 'Kachi', 'Samuraj pieszy'),
    p(13, 'Umamawari', 'Konna straż pana'),
    p(17, 'Kumigashira', 'Dowódca oddziału'),
    p(21, 'Gokenin', 'Wasal szoguna'),
    p(25, 'Hatamoto', 'Chorągiewny szoguna'),
    p(30, 'Bugyō', 'Zarządca'),
    p(35, 'Samurai-daishō', 'Dowódca samurajów'),
    p(40, 'Karō', 'Pierwszy doradca rodu'),
    p(46, 'Daimyō', 'Pan feudalny'),
    p(53, 'Rōjū', 'Rada szoguna'),
    p(60, 'Shōgun', 'Rządzisz krajem')
  ]) },
  { id: 'rycerz', name: 'Rycerstwo', icon: '⚔️', about: 'Od obozowego ciury do króla. Dawne polskie urzędy w uproszczonej kolejności.', ranks: pics('rycerz', [
    p(1, 'Ciura obozowy', 'Nosi wiadra za wojskiem'),
    p(2, 'Pachołek', 'Dostał widły'),
    p(4, 'Paź', 'Uczy się na dworze'),
    p(6, 'Giermek', 'Nosi broń rycerza'),
    p(9, 'Łucznik', 'Trafia z daleka'),
    p(12, 'Zbrojny', 'Pierwszy własny pancerz'),
    p(15, 'Kopijnik', 'Szarża z kopią'),
    p(18, 'Rycerz pasowany', 'Miecz na ramieniu'),
    p(22, 'Rycerz chorągiewny', 'Własny herb i ludzie'),
    p(26, 'Rotmistrz', 'Prowadzi rotę'),
    p(30, 'Chorąży koronny', 'Niesie znak króla'),
    p(35, 'Kasztelan', 'Pan na zamku'),
    p(40, 'Wojewoda', 'Prowadzi całą ziemię'),
    p(46, 'Hetman polny', 'Husaria czeka na znak'),
    p(53, 'Hetman wielki koronny', 'Buława jest Twoja'),
    p(60, 'Król', 'Korona pasuje idealnie')
  ]) }
];
export const pathById = (id?: string) => PATHS.find(x => x.id === id) || PATHS[0];
/** Po najwyższej randze poziomy dalej coś dają: gwiazdka co 3 poziomy. */
export const TOP = 60, STAR_EVERY = 3;
export const starsFor = (level: number) => Math.max(0, Math.floor((level - TOP) / STAR_EVERY));
export const rankIndex = (level: number, path?: string) => Math.max(0, pathById(path).ranks.filter(x => level >= x.lvl).length - 1);
export function rankFor(level: number, path?: string): Rank {
  const x = pathById(path).ranks[rankIndex(level, path)], over = starsFor(level);
  return over ? { ...x, over } : x;
}
export const rankName = (x: Rank) => x.name + (x.over ? ' ★' + x.over : '');
