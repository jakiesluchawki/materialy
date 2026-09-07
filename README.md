# Materiały

Stały katalog roboczy Mieszka: **https://jakiesluchawki.github.io/materialy/**.
Kampanie, teksty, ilustracje i tapety projektów w jednym miejscu. Zachowujemy istniejący adres i podstrony, żeby zapisane skróty nadal działały.

## Rozszerzanie katalogu

1. Dopisz projekt, paczkę lub link w `catalog.json`. Podawaj sprawdzone adresy istniejących galerii i plików. Oznaczaj szkice oraz powiększone eksporty.
2. Uruchom `node tools/render.mjs`. Generator odświeża strony i manifest. Zachowuje galerię tapet Wiciograwitacji oraz jej pliki.
3. Sprawdź podgląd strony, linki i zmiany. Publikacja odbywa się przez GitHub Pages z gałęzi `main`, z katalogu głównego.

Nie trzeba kopiować całych bibliotek z repozytoriów aplikacji. Nowe materiały mogą prowadzić do istniejących galerii, plików i wydań. Nie umieszczaj tutaj prywatnych notatek, lokalnych indeksów źródeł ani ścieżek z komputera.

Dodanie materiału do katalogu nie jest publikacją posta w social mediach. Plansza autora w sekcji wspólnej pozostaje szkicem do oceny.

## Kampanie i tapety

Pięć podstron: GDZIE ŻABA, WICIOGRAWITACJA, CHMURNIK, PogodaPark i Mieszko. Podstrona Mieszko zbiera opowieści autora i kompozycje obejmujące kilka projektów.

`campaigns.json` przechowuje kolejność plansz, copy i dane galerii. Gotowe pliki są w `kampanie/`, a osobne galerie tapet w `tapety/`. `node tools/render.mjs` odświeża cały katalog, galerie i manifest; nie renderuje grafik social ani nie generuje nowych ilustracji. ZIP-y kampanii są w GitHub Releases, a pojedyncze obrazy oraz PDF-y dostępne także bezpośrednio na stronie.
