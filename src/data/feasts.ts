// Wyzwania na święta: w dany dzień pojawiają się na ekranie Dziś, ze zdjęciem i kolorami motywu tego święta.
// id jest takie samo jak w src/logic/events.ts i src/logic/themes.ts. Nagrodą są odznaki; XP i poziom są tylko za treningi.
export interface Feast {
  id: string; icon: string; name: string; title: string;
  text: string;                   // co zrobić
  goal: number; unit?: string;    // bez jednostki wystarczy jedno dotknięcie
  done: string;                   // komunikat po zaliczeniu
  kcal?: number;                  // orientacyjnie, na sztukę
  omens?: string[];               // wróżby: po zaliczeniu odkrywa się jedna, co roku inna
}

export const FEASTS: Feast[] = [
  { id: 'nowyrok', icon: '🥂', name: 'Nowy Rok', title: 'Toast za nowy rok', text: 'Dziś zaszalej. Wznieś toast szampanem, z procentami albo bez, i powiedz na głos, co podniesiesz w tym roku.', goal: 1, done: 'Na zdrowie! Teraz trzeba to podnieść.' },
  { id: 'krolowie', icon: '👑', name: 'Trzej Królowie', title: 'Trzy dary dla ciała', text: 'Porządny posiłek z białkiem, spacer i wczesne spanie. Odhacz każdy dar.', goal: 3, unit: 'dary', done: 'Komplet darów. Król może być z siebie dumny.' },
  { id: 'walentynki', icon: '❤️', name: 'Walentynki', title: '14 pompek z dedykacją', text: 'Serce to też mięsień. Zrób 14 pompek dla kogoś, kogo lubisz, i powiedz tej osobie o tym.', goal: 1, done: 'Romantyzm na poziomie mistrzowskim.' },
  { id: 'paczek', icon: '🍩', name: 'Tłusty czwartek', title: 'Pączki na masę', text: 'Zjedz 3 pączki, żeby dobić masę. Dziś lukier to paliwo. Smacznego!', goal: 3, unit: 'pączki', kcal: 300, done: 'Masa zrobiona. Jutro przerobimy ją na siłę.' },
  { id: 'kobiety', icon: '💐', name: 'Dzień Kobiet', title: 'Kwiaty dla silnej kobiety', text: 'Daj kwiaty albo powiedz coś miłego ważnej dla Ciebie kobiecie. To Twoje święto? Zrób dziś coś tylko dla siebie.', goal: 1, done: 'Pięknie. Tak się to robi.' },
  { id: 'mezczyzn', icon: '🥩', name: 'Dzień Mężczyzn', title: 'Kawał białka i telefon do kumpla', text: 'Zjedz porządną porcję białka i odezwij się do kumpla, z którym dawno nie było kontaktu.', goal: 1, done: 'Białko jest, kumpel jest. Dobry dzień.' },
  { id: 'patryk', icon: '☘️', name: 'Dzień św. Patryka', title: 'Zielono na talerzu', text: 'Zjedz 3 zielone rzeczy: brokuł, ogórek, szpinak, kiwi, co lubisz.', goal: 3, unit: 'zielone', done: 'Szczęście i błonnik są po Twojej stronie.' },
  { id: 'wiosna', icon: '🌱', name: 'Pierwszy dzień wiosny', title: 'Pół godziny na dworze', text: 'Wyjdź na co najmniej 30 minut: spacer, rower albo trening pod chmurką.', goal: 1, done: 'Sezon na świeże powietrze otwarty.' },
  { id: 'prima', icon: '🤡', name: 'Prima aprilis', title: 'Zrób komuś żart', text: 'Niewinny, taki, z którego śmieją się obie strony. Zdejmowanie komuś talerzy ze sztangi odpada.', goal: 1, done: 'Mamy Cię! To naprawdę zaliczone.' },
  { id: 'wielkanoc', icon: '🥚', name: 'Wielkanoc', title: 'Jajka mocy', text: 'Zjedz przez święta 4 jajka. Każde to około 6 g białka.', goal: 4, unit: 'jajka', done: 'Około 24 g białka prosto z koszyczka.' },
  { id: 'maj3', icon: '🇵🇱', name: '3 maja', title: 'Majówkowy grill', text: 'Wrzuć na ruszt porządne mięso albo warzywa i zjedz w dobrym towarzystwie.', goal: 1, done: 'Majówka zaliczona, białko też.' },
  { id: 'matki', icon: '📞', name: 'Dzień Matki', title: 'Zadzwoń do mamy', text: 'Zadzwoń, wpadnij z kwiatami albo pomyśl o niej ciepło przez chwilę.', goal: 1, done: 'Najważniejszy rekord dnia.' },
  { id: 'dziecko', icon: '🍦', name: 'Dzień Dziecka', title: 'Lody i zero powagi', text: 'Zjedz lody i zrób coś, co dawało Ci radość w dzieciństwie.', goal: 1, done: 'Wiek to tylko liczba na liczniku.' },
  { id: 'lato', icon: '🏖️', name: 'Początek lata', title: 'Ruch pod gołym niebem', text: 'Popływaj, pobiegaj, pograj w piłkę albo zrób trening na dworze.', goal: 1, done: 'Forma na lato? Jest. Lato? Też.' },
  { id: 'halloween', icon: '🎃', name: 'Halloween', title: 'Ćwiczenie, którego się boisz', text: 'Zrób 3 serie ćwiczenia, którego zwykle unikasz, z lekkim ciężarem. W nagrodę cukierek.', goal: 3, unit: 'serie', done: 'Strach pokonany. Cukierek się należy.' },
  { id: 'listopad11', icon: '🥐', name: '11 listopada', title: 'Rogal świętomarciński', text: 'Zjedz rogala na Święto Niepodległości. Masa narodowa sama się nie zrobi.', goal: 1, done: 'Niepodległość smakuje białym makiem.' },
  { id: 'dziekczynienie', icon: '🦃', name: 'Święto Dziękczynienia', title: 'Podziękuj 3 osobom', text: 'Napisz albo zadzwoń do 3 osób, które Ci w tym roku pomogły. Indyk mile widziany.', goal: 3, unit: 'osoby', done: 'Trzy osoby mają dziś lepszy dzień.' },
  { id: 'mikolajki', icon: '🎁', name: 'Mikołajki', title: 'Zostań Mikołajem', text: 'Podrzuć komuś mały prezent. Baton białkowy też się liczy.', goal: 1, done: 'Ho, ho, ho! Dobra robota.' },
  { id: 'swieta', icon: '🥟', name: 'Boże Narodzenie', title: '12 potraw na masę', text: 'Spróbuj przez święta 12 potraw, od barszczu po makowiec. Świąteczna masa się liczy.', goal: 12, unit: 'potraw', done: 'Dwanaście z dwunastu. Masa świąteczna zrobiona.' },
  { id: 'sylwester', icon: '🎆', name: 'Sylwester', title: 'Ostatnia seria roku', text: 'Zrób dziś ostatnią serię roku, choćby 20 pompek przed wyjściem. A potem zaszalej!', goal: 1, done: 'Rok domknięty ostatnią serią. Baw się dobrze!' },
  { id: 'babcia', icon: '🥧', name: 'Dzień Babci i Dziadka', title: 'Dokładka u babci', text: 'Odwiedź babcię lub dziadka albo zadzwoń. Dokładki się nie odmawia. Nie masz już do kogo? Powspominaj chwilę.', goal: 1, done: 'Babcia dumna, masa zrobiona.' },
  { id: 'pizza', icon: '🍕', name: 'Dzień Pizzy', title: 'Pizza na masę', text: 'Zjedz 4 kawałki pizzy. Dziś węglowodany mają święto.', goal: 4, unit: 'kawałki', kcal: 270, done: 'Glikogen uzupełniony. Jutro przysiady.' },
  { id: 'smigus', icon: '💦', name: 'Śmigus-dyngus', title: 'Bitwa na wodę', text: 'Oblej 3 osoby (te, które się na to zgodzą), a potem dopij swój cel wody.', goal: 3, unit: 'osoby', done: 'Wszyscy mokrzy. Tradycji stało się zadość.' },
  { id: 'kupala', icon: '🔥', name: 'Noc Kupały', title: 'Trening pod chmurką', text: 'Najkrótsza noc w roku. Zrób trening, bieg albo długi spacer na dworze, najlepiej przy zachodzie słońca.', goal: 1, done: 'Kwiat paproci znaleziony. Był w Tobie.' },
  { id: 'ojciec', icon: '🔧', name: 'Dzień Ojca', title: 'Czas dla taty', text: 'Zadzwoń do taty, pomóż mu w czymś albo wspomnij go przez chwilę. Jesteś tatą? Zrób coś z dziećmi.', goal: 1, done: 'Najsilniejszy facet w mieście ma dziś dobry dzień.' },
  { id: 'pies', icon: '🐕', name: 'Dzień Psa', title: 'Spacer z psem', text: 'Idź na co najmniej 45 minut z psem, swoim albo znajomego. Bez psa też się liczy, ale kłaniasz się każdemu po drodze.', goal: 1, done: 'Kto jest dobrym sportowcem? No kto?' },
  { id: 'przyjazn', icon: '🤝', name: 'Dzień Przyjaźni', title: 'Trening we dwoje', text: 'Potrenuj dziś ze znajomym albo wyślij mu to wyzwanie i zróbcie po 50 powtórzeń czegokolwiek.', goal: 1, done: 'Razem ciężary są lżejsze. No, prawie.' },
  { id: 'wojsko', icon: '🎖️', name: 'Święto Wojska Polskiego', title: 'Pompki na rozkaz', text: 'Baczność! 3 serie po 15 pompek, z pełnym zakresem. Mogą być na kolanach.', goal: 3, unit: 'serie', done: 'Spocznij. Rozkaz wykonany.' },
  { id: 'chlopak', icon: '🥊', name: 'Dzień Chłopaka', title: 'Pojedynek na pompki', text: 'Zrób jedną serię pompek na maksa i wyślij wynik kumplowi. Niech spróbuje go pobić. Dziewczyny też mogą rozdawać karty.', goal: 1, done: 'Rękawica rzucona.' },
  { id: 'kawa', icon: '☕', name: 'Dzień Kawy', title: 'Naturalna przedtreningówka', text: 'Wypij dobrą kawę przed treningiem albo spacerem. Nie pijesz kawy? Herbata przejdzie.', goal: 1, done: 'Kofeina weszła. Sztanga się boi.' },
  { id: 'andrzejki', icon: '🔮', name: 'Andrzejki', title: 'Wróżba treningowa', text: 'Pomyśl o swoim celu, przelej wosk przez klucz i sprawdź, co wyszło.', goal: 1, done: 'Wosk przemówił.',
    omens: ['Wyszła sztanga. Czeka Cię rekord, którego się nie spodziewasz.', 'Wyszła góra. Powoli, ale wejdziesz na sam szczyt.', 'Wyszły skrzydła. Podciąganie zacznie iść lżej.', 'Wyszedł niedźwiedź. Zadbaj o sen, a siła sama przyjdzie.', 'Wyszła błyskawica. Krótkie, mocne treningi będą Twoją bronią.', 'Wyszły dwie postacie. Ktoś dołączy do Twoich treningów.', 'Wyszedł żółw. Technika przed ciężarem, a wygrasz wyścig.', 'Wyszła korona. W tym roku ktoś zapyta Cię o radę na siłowni.', 'Wyszła kropla. Pij wodę, wosk się nie myli.', 'Wyszedł znak zapytania. Zrób ćwiczenie, którego jeszcze nie znasz.'] },
  { id: 'barborka', icon: '⛏️', name: 'Barbórka', title: 'Szychta na ciężko', text: 'Zrób 4 ciężkie serie ciągnięcia: martwy ciąg, wiosłowanie albo podciąganie. Szczęść Boże!', goal: 4, unit: 'serie', done: 'Szychta skończona. Czas na zasłużony obiad.' },
  { id: 'nnn', icon: '🥜', name: 'No Nut November', title: 'No Nut November', text: 'Cały listopad bez. Dołącz do 7 listopada, jeśli trzymasz się od pierwszego dnia. Gramy fair: jak polegniesz, przyznaj się.', goal: 1, done: '30 dni. Wola ze stali.' }
];
export const feastById = (id: string) => FEASTS.find(f => f.id === id);
