# Zdjęcia motywów

Tła (`src/assets/themes`), metalowe odznaki (`src/assets/emblems`) i faktury liter (`src/assets/ink`) wygenerował darmowy model AI uruchomiony lokalnie, bez kluczy i limitów:
[Lykon/dreamshaper-xl-lightning](https://huggingface.co/Lykon/dreamshaper-xl-lightning) (licencja OpenRAIL++). Ostrość podniósł
[Real-ESRGAN](https://github.com/xinntao/Real-ESRGAN) `realesr-general-x4v3` (BSD-3). Nie ma tu cudzych zdjęć.

- `obrazy.json`: opis i ziarno każdego obrazu (id zaczynające się od `e-` to odznaki, od `t-` faktury liter),
- `generuj.py`: generator. Potrzebuje Pythona z `torch`, `diffusers`, `transformers` i `pillow` oraz pobranego modelu:
  `python generuj.py KATALOG_MODELU realesr-general-x4v3.pth [id…]` (około 45 s na tło na 4 rdzeniach),
- `palety.mjs`: kolory ciemnych motywów. Po zmianie: `node scripts/theme-art/palety.mjs`.

Nowy motyw: opis w `obrazy.json`, wiersz w `palety.mjs`, wpis w `src/logic/themes.ts`. Święto potrzebuje też daty w `src/logic/events.ts`.

Dwa tła mają ręczną poprawkę: `maj3` powstał z naszkicowanej biało-czerwonej flagi (img2img, siła 0,6), żeby kolory były na pewno właściwe, a `dziura` jest odbita w pionie i przycięta.
