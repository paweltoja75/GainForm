# Ruch ćwiczeń i miniaturki

Jeden opis ruchu w `src/motion/moves/` daje i animację w aplikacji, i miniaturkę w `public/cw/<id>.webp`.

Nowe ćwiczenie:
1. Dodaj jego `id` w pliku z podobnymi ruchami (`press`, `floor`, `bar`, `legs`, `hinge`, `pull`, `iso`, `core`, `full`, `care` = stawy i rozciąganie). Najczęściej wystarczy istniejący klocek z innymi parametrami. Układ opisuje `src/motion/solve.ts`, a klocki `src/motion/kit.ts`.
2. Obejrzyj: `node scripts/motion/render.mjs sheet /tmp/a.png id 0,.25,key` (fazy ruchu; czwarty argument to obrót kamery). Czerwone liczby = dłoń albo stopa nie sięga celu. Sprawdź, czy dłoń trzyma sprzęt.
3. Zrób miniaturkę: `node scripts/motion/render.mjs thumbs id,id2`. Bez listy robi wszystkie.

Po zmianie wyglądu postaci (`src/body3d`, `src/motion/look.ts`) zrób wszystkie miniaturki od nowa. `scripts/check-exercises.mjs` przerywa budowanie, gdy brakuje ruchu albo obrazka.
