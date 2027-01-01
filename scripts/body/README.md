# Postać 3D

`bake.py` buduje pliki w `src/assets/body`:

- `male.bin`, `female.bin`: ta sama siatka w wersji szczupłej i maksymalnej oraz położenie stawów,
- `mesh.bin`, `rig.json`: trójkąty, UV, kości i udział partii mięśniowych w każdym wierzchołku,
- `normal.webp`, `mask.webp`, `groups.png`: rzeźba, włókna ze strojem i ścięgnami, numer partii.

Głowa (maska zdjęta z głowy manekina), oczy, spodenki i buty powstają w `parts.py` i są doklejone na końcu siatki (numer materiału w `mesh.bin`).

Mięśnie to wielokąty w `muscles.py` (rysowane dla lewej strony, prawa jest odbiciem). Po zmianie uruchom:

    pip install numpy scipy pillow matplotlib
    MPFB=<katalog mpfb2> python3 scripts/body/bake.py -v

Ciało bazowe, cele kształtu i wagi kości pochodzą z MakeHuman/MPFB2 na licencji **CC0**. Katalog `mpfb2`
(z plikiem `LICENSE.md`) jest w paczce `anny` 0.6.2 na PyPI: `anny/data/mpfb2`. Podział na mięśnie, rzeźba,
pozy i grafika są nasze. Nie dokładaj modeli o innej licencji.

W aplikacji: `src/body3d` (silnik, pozy, shadery), `src/ui/Body3D.tsx` (kolory i pokaz), `src/logic/physique.ts` (wzrost partii),
`src/screens/Physique.tsx` (ekran).
