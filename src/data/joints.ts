// Krótkie zestawy na nadgarstki, biodra i kolana: odtwarza je Rozciąganie w Narzędziach (głos, odliczanie i ruch).
// Nadgarstki według programu AAOS dla cieśni nadgarstka (rozciąganie po 15 s, ślizgi ścięgien i nerwu) i zaleceń Kaiser Permanente.
// Kolejność i czasy pozostałych zestawów są ułożone dla aplikacji, nie przepisane z jednego programu.
export type Joint = 'wrist' | 'hip' | 'knee';
export interface RoutineStep { t: string; sec: number; ex?: string; flip?: boolean } // flip = odbicie lustrzane: ćwiczy druga strona
export interface Routine { id: string; joint: Joint; icon: string; title: string; when: string; gear?: string; pic: string; steps: RoutineStep[] }

const s = (ex: string, sec: number, t: string): RoutineStep => ({ ex, sec, t });
/** To samo na obie strony: rysunek pierwszej pokazuje ruch z bazy, a drugiej jego odbicie. */
const both = (ex: string, sec: number, a: string, b: string): RoutineStep[] => [{ ex, sec, t: a }, { ex, sec, t: b, flip: true }];

export const JOINTS: { id: Joint; name: string; note: string }[] = [
  { id: 'wrist', name: 'Nadgarstki', note: 'Ma lekko ciągnąć, nie boleć. W pracy trzymaj nadgarstek prosto i zmieniaj rękę. Drętwienie palców w nocy, słabszy chwyt albo objawy dłuższe niż kilka tygodni pokaż lekarzowi: ćwiczenia mogą pomóc, ale nie zastąpią badania.' },
  { id: 'hip', name: 'Biodra', note: 'Ruszaj się w zakresie bez bólu. Kłucie w pachwinie to znak, żeby zmniejszyć ruch. Ból w spoczynku albo po upadku pokaż lekarzowi.' },
  { id: 'knee', name: 'Kolana', note: 'Samo strzelanie bez bólu jest zwykle niegroźne. Do lekarza idź, gdy strzelaniu towarzyszy ból, kolano puchnie, blokuje się albo ucieka.' }
];

export const ROUTINES: Routine[] = [
  // ---------- nadgarstki ----------
  {
    id: 'j_wrist_warm', pic: 'wrist_prayer_stretch', joint: 'wrist', icon: '🔥', title: 'Rozgrzewka nadgarstków', when: 'przed wyciskaniem, pompkami i staniem na rękach',
    steps: [
      s('wrist_circles', 30, 'Krążenia nadgarstków. W połowie zmień kierunek.'),
      s('tendon_glide', 30, 'Palce prosto, haczyk, prosto, luźna pięść. Powoli.'),
      s('wrist_prayer_stretch', 20, 'Dłonie złożone. Opuszczaj je w stronę pasa.'),
      s('wrist_rocks', 40, 'Klęk podparty. Bujaj się w przód i w tył nad dłońmi.'),
      s('wrist_circles', 20, 'Jeszcze raz krążenia, luźno.')
    ]
  },
  {
    id: 'j_wrist_work', pic: 'wrist_flexor_stretch', joint: 'wrist', icon: '⏸️', title: 'Przerwa w pracy', when: 'na stojąco, kilka razy dziennie',
    steps: [
      s('tendon_glide', 30, 'Palce prosto, haczyk, prosto, luźna pięść.'),
      ...both('wrist_flexor_stretch', 15, 'Lewa ręka prosto, palce w górę. Przyciągnij je lekko.', 'Prawa ręka prosto, palce w górę. Przyciągnij je lekko.'),
      ...both('wrist_extensor_stretch', 15, 'Lewa ręka prosto, palce w dół. Przyciągnij grzbiet dłoni.', 'Prawa ręka prosto, palce w dół. Przyciągnij grzbiet dłoni.'),
      s('wrist_circles', 20, 'Luźne krążenia i strząśnij dłonie.')
    ]
  },
  {
    id: 'j_wrist_relief', pic: 'median_glide', joint: 'wrist', icon: '🌙', title: 'Ulga po pracy', when: 'wieczorem, spokojnie',
    steps: [
      s('wrist_circles', 30, 'Wolne krążenia nadgarstków w obie strony.'),
      s('tendon_glide', 45, 'Ślizgi ścięgien: prosto, haczyk, prosto, luźna pięść.'),
      ...both('median_glide', 40, 'Lewa ręka: pięść, palce prosto, dłoń w tył, obrót w górę. Przy mrowieniu zmniejsz ruch.', 'Prawa ręka: pięść, palce prosto, dłoń w tył, obrót w górę.'),
      ...both('wrist_flexor_stretch', 30, 'Lewa ręka prosto, palce w górę. Oddychaj.', 'Prawa ręka prosto, palce w górę. Oddychaj.'),
      ...both('wrist_extensor_stretch', 30, 'Lewa ręka prosto, palce w dół.', 'Prawa ręka prosto, palce w dół.'),
      s('wrist_prayer_stretch', 30, 'Dłonie złożone. Opuść je do lekkiego ciągnięcia i trzymaj.')
    ]
  },
  {
    id: 'j_wrist_gear', pic: 'wrist_curl_reverse', joint: 'wrist', icon: '🏋️', title: 'Mocne nadgarstki', when: '2–3 razy w tygodniu, lekko', gear: 'lekki hantel, gumka',
    steps: [
      s('wrist_circles', 20, 'Krążenia na rozgrzanie.'),
      s('wrist_curl_reverse', 40, 'Dłonie w dół, przedramiona na udach. Unoś wierzch dłoni, wolno opuszczaj.'),
      s('wrist_curl_db', 40, 'Dłonie w górę. Zginaj same nadgarstki.'),
      ...both('wrist_curl_pronation', 30, 'Lewa ręka: wolno obracaj hantel w jedną i drugą stronę.', 'Prawa ręka: wolno obracaj hantel w jedną i drugą stronę.'),
      ...both('finger_ext_band', 30, 'Gumka na palcach lewej dłoni. Rozwieraj je i wolno zwieraj.', 'Gumka na palcach prawej dłoni. Rozwieraj je i wolno zwieraj.'),
      s('tendon_glide', 20, 'Na koniec luźne ślizgi ścięgien.')
    ]
  },
  // ---------- biodra ----------
  {
    id: 'j_hip_warm', pic: 'hip_circles', joint: 'hip', icon: '🔥', title: 'Rozgrzewka bioder', when: 'przed przysiadami i martwym ciągiem',
    steps: [
      ...both('hip_circles', 30, 'Lewe kolano w górę, w bok i w dół. Duże koła.', 'Prawe kolano w górę, w bok i w dół.'),
      ...both('leg_swing', 25, 'Lewa noga: luźne wymachy w przód i w tył.', 'Prawa noga: luźne wymachy w przód i w tył.'),
      s('hip_9090', 40, 'Siad, ręce z tyłu. Przekładaj kolana na boki.'),
      s('glute_bridge', 30, 'Mostek: unoś biodra i napnij pośladki na górze.'),
      s('squat_bw_hold', 30, 'Zejdź do przysiadu i zostań. Pięty na ziemi.')
    ]
  },
  {
    id: 'j_hip_work', pic: 'hip_flexor_standing', joint: 'hip', icon: '⏸️', title: 'Przerwa w pracy', when: 'na stojąco, po długim chodzeniu i staniu',
    steps: [
      ...both('hip_circles', 20, 'Lewe kolano w górę, w bok i w dół.', 'Prawe kolano w górę, w bok i w dół.'),
      ...both('hip_flexor_standing', 25, 'Lewa noga z tyłu. Napnij pośladek i przesuń biodra w przód.', 'Prawa noga z tyłu. Napnij pośladek i przesuń biodra w przód.'),
      ...both('leg_swing', 15, 'Lewa noga: luźne wymachy.', 'Prawa noga: luźne wymachy.')
    ]
  },
  {
    id: 'j_hip_relief', pic: 'hip_figure4', joint: 'hip', icon: '🌙', title: 'Luźne biodra po pracy', when: 'wieczorem, na podłodze',
    steps: [
      s('hip_9090', 45, 'Siad, ręce z tyłu. Wolno przekładaj kolana na boki.'),
      ...both('hip_flexor_stretch', 45, 'Klęk na prawym kolanie. Napnij pośladek i przesuń biodra w przód.', 'Klęk na lewym kolanie. Napnij pośladek i przesuń biodra w przód.'),
      ...both('hip_figure4', 45, 'Na plecach: lewa kostka na prawym kolanie. Przyciągnij udo.', 'Zmiana: prawa kostka na lewym kolanie. Przyciągnij udo.'),
      s('cat_cow', 30, 'Koci grzbiet. Wolno, razem z oddechem.')
    ]
  },
  {
    id: 'j_hip_gear', pic: 'band_walk_side', joint: 'hip', icon: '🎗️', title: 'Mocne biodra z gumą', when: '2–3 razy w tygodniu', gear: 'guma na kolana',
    steps: [
      s('band_walk_side', 40, 'Lekki przysiad, guma nad kolanami. Kroki w bok, tam i z powrotem.'),
      ...both('abductor_clam', 35, 'Leżysz na prawym boku. Otwieraj lewe kolano jak muszlę.', 'Leżysz na lewym boku. Otwieraj prawe kolano jak muszlę.'),
      s('glute_bridge', 40, 'Mostek, guma nad kolanami. Rozpychaj ją lekko na boki.'),
      s('band_walk_side', 40, 'Jeszcze raz kroki w bok.')
    ]
  },
  // ---------- kolana ----------
  {
    id: 'j_knee_warm', pic: 'lunge_reverse_bw', joint: 'knee', icon: '🔥', title: 'Rozgrzewka kolan', when: 'przed treningiem nóg i bieganiem',
    steps: [
      s('calf_bw', 30, 'Wspięcia na palce, na stopniu albo na podłodze.'),
      ...both('leg_swing', 20, 'Lewa noga: luźne wymachy.', 'Prawa noga: luźne wymachy.'),
      s('sit_to_stand', 40, 'Wstawaj z krzesła bez pomocy rąk. Kolana nad stopami.'),
      s('lunge_reverse_bw', 40, 'Wykroki w tył, na zmianę. Płytko, potem głębiej.'),
      s('squat_bw', 30, 'Spokojne przysiady, za każdym razem trochę niżej.')
    ]
  },
  {
    id: 'j_knee_work', pic: 'calf_stretch_wall', joint: 'knee', icon: '⏸️', title: 'Przerwa w pracy', when: 'na stojąco, po długim staniu',
    steps: [
      s('calf_bw', 25, 'Wspięcia na palce. Ruszasz łydki po staniu.'),
      s('squat_bw', 30, 'Spokojne przysiady do wygodnej głębokości.'),
      ...both('quad_stretch_standing', 20, 'Lewa pięta do pośladka. Przytrzymaj się ściany.', 'Prawa pięta do pośladka. Przytrzymaj się ściany.'),
      ...both('calf_stretch_wall', 20, 'Dłonie o ścianę, lewa noga z tyłu, pięta w ziemię.', 'Dłonie o ścianę, prawa noga z tyłu, pięta w ziemię.')
    ]
  },
  {
    id: 'j_knee_squat', pic: 'squat_bw', joint: 'knee', icon: '🦵', title: 'Codzienne przysiady', when: 'codziennie, gdy w pracy mało kucasz',
    steps: [
      s('sit_to_stand', 40, 'Wstawaj z krzesła bez pomocy rąk, siadaj powoli.'),
      s('squat_bw', 40, 'Przysiady: w dół trzy sekundy, w górę spokojnie.'),
      s('calf_tibialis', 30, 'Plecy o ścianę. Unoś palce stóp.'),
      s('squat_bw_hold', 30, 'Zejdź do przysiadu i zostań. Możesz trzymać się framugi.'),
      s('wall_sit', 30, 'Krzesełko przy ścianie. Oddychaj.'),
      s('squat_bw', 30, 'Ostatnie przysiady, równo i bez pośpiechu.')
    ]
  },
  {
    id: 'j_knee_relief', pic: 'quad_stretch_standing', joint: 'knee', icon: '🌙', title: 'Ulga po staniu', when: 'wieczorem',
    steps: [
      ...both('quad_stretch_standing', 30, 'Lewa pięta do pośladka, kolana blisko siebie.', 'Prawa pięta do pośladka, kolana blisko siebie.'),
      ...both('hamstring_stretch', 30, 'Lewa pięta na podwyższeniu. Pochyl się z prostymi plecami.', 'Prawa pięta na podwyższeniu. Pochyl się z prostymi plecami.'),
      ...both('calf_stretch_wall', 30, 'Lewa noga z tyłu, kolano proste, pięta w ziemię.', 'Prawa noga z tyłu, kolano proste, pięta w ziemię.'),
      ...both('quad_leg_raise_lying', 25, 'Na plecach: lewa noga prosta. Unoś ją i wolno opuszczaj.', 'Prawa noga prosta. Unoś ją i wolno opuszczaj.')
    ]
  },
  {
    id: 'j_knee_gear', pic: 'knee_ext_band', joint: 'knee', icon: '🎗️', title: 'Mocne kolana z gumą', when: '2–3 razy w tygodniu', gear: 'guma',
    steps: [
      ...both('knee_ext_band', 40, 'Guma za lewym kolanem. Dociskaj kolano do wyprostu, sekunda przerwy.', 'Guma za prawym kolanem. Dociskaj kolano do wyprostu.'),
      s('squat_band', 40, 'Przysiady z gumą pod stopami.'),
      s('band_walk_side', 40, 'Guma nad kolanami. Kroki w bok, tam i z powrotem.'),
      s('glute_bridge', 30, 'Mostek: pośladki też pilnują kolan.')
    ]
  }
];
export const routineMin = (r: Routine) => Math.max(1, Math.round(r.steps.reduce((a, x) => a + x.sec, 0) / 60));
