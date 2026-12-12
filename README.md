# Materiały

Katalog Mieszka Mahbooba. [Stały adres](https://jakiesluchawki.github.io/materialy/) prowadzi do ostatniego wydania przekazanego do GitHub Pages. Zapis plików na komputerze nie zmienia tej wersji.

Na początku jest [sześć relacji Mieszka](kampanie/mieszko-piec-minut/) o Pracowni harmonii, Chmurniku i Kosmicznym Laboratorium. Pod nimi znajdziesz osobne serie o każdym projekcie. Dział `mieszko/` łączy projekty. Starsze materiały, GDZIE ŻABA i PogodaPark oraz podstrony dawnych galerii pozostają pod swoimi adresami. Kosmiczne Laboratorium zachowuje skrót `wiciograwitacja/`.

## Oglądanie i wybór

1. Wejdź w projekt. U góry możesz zmienić serię, przeskoczyć do miniatury, użyć strzałek albo przesunąć palcem po grafice. Kliknięcie planszy otwiera duży widok. W nowych seriach przełącznik pozwala przymierzyć naklejkę Link. Dodaje się ją już w aplikacji Instagram.
2. Użyj **Akceptuję**, **Do poprawy** albo **Uwaga**. Ponowne wybranie tej samej oceny ją wycofuje. Komentarz zostaje, dopóki go nie usuniesz. **Następna do oceny** omija ocenione plansze.
3. **Pobierz wybór** zbiera zaakceptowane relacje z oglądanej serii. **Moje uwagi** zbiera oceny i notatki z całego katalogu. Z tego miejsca możesz pobrać zaakceptowane plansze z wielu projektów. W paczce są oryginalne grafiki, podpisy i dostępne linki. Pobranie pełnej kampanii lub pojedynczego JPG pozostaje niezależną opcją.
4. Rozwiń nazwę kanału w tekstach postów. W nowych kampaniach obok treści są podglądy odpowiadających jej grafik i dokumentów. Oceny dotyczą pionowych plansz Stories.
5. Zapisz **Uwagi w TXT**, aby przekazać komentarze. **Kopia ocen** zapisuje dane do przeniesienia. **Wczytaj kopię** pokazuje, ile wpisów dojdzie i ile zastąpi obecne po zatwierdzeniu.

Oceny są prywatne dla tej przeglądarki i adresu. Nie ma kont ani wysyłania notatek. Przed zmianą komputera, przeniesieniem pliku lub wyczyszczeniem danych zapisz kopię ocen. Pliki z uwagami przechowuj poza katalogiem publicznym. Po zmianie treści, obrazu lub linku nowy wariant planszy wymaga własnej oceny. Wybór materiałów nie uruchamia publikacji.

## Jak odświeżyć katalog

Pole `lead` w `catalog.json` wybiera serię na stronie głównej i w dziale autora. Serie `storiesOnly` mają własny podgląd, pliki JPG i paczkę z adresami naklejek. Dotychczasowe posty i pozostałe formaty zachowują swoje adresy.

Strona składa się ze zwykłych plików. Wystarczy Node.js w aktualnej wersji. Prace nad tą wersją sprawdzono w Node.js 24.

- `catalog.json` opisuje kolejność projektów, najnowsze serie, galerie, tapety i starsze paczki.
- `campaigns.json` opisuje kampanie z własnymi plikami w `kampanie/`. Pliki drukowane, karuzele, podglądy, opisy, źródła i paczki ZIP przygotowuje się przed składaniem strony.
- `archive.json` zawiera serie z wcześniejszych bibliotek. Podglądy pozostają w `assets/podglady/`. Większość dawnych oryginałów pobiera się bezpośrednio u źródła. Przy tym potrzebny jest internet. Wybrane wcześniejsze paczki są w GitHub Releases.
- `tools/render.mjs` składa strony i spis plików. Odczytuje też istniejącą galerię `tapety/wiciograwitacja/index.html`. Zachowaj ją wraz z filtrami.
- `tools/check.mjs` weryfikuje pliki, opisy, zgodność modułu ocen i wybieranie plansz do pobrania. Działa na sztucznych ocenach.
- `tools/portable.mjs` składa przenośny podgląd najnowszych serii i wpisów w jednym pliku HTML.

```sh
node tools/render.mjs
node tools/check.mjs
node tools/portable.mjs "../Relacje - podglad.html"
```

Do pełnego katalogu użyj podglądu przez lokalny serwer WWW. Przy otwieraniu poszczególnych stron wprost z dysku przeglądarka może rozdzielić oceny między pliki lub zablokować pakowanie. Plik przenośny ma ilustracje i oryginały nowych Stories w środku, więc nadaje się do pracy bez połączenia. Linki do aplikacji wymagają internetu.

## Zakres zmian

Aktualizując serię, sprawdź teksty, odnośniki, opisy dostępności, podglądy, dokument, wszystkie formaty i archiwa. Nie dodawaj prywatnych notatek, lokalnych ścieżek, historii pracy ani kopii ocen. Publikacja strony wymaga osobnego polecenia. GitHub Pages korzysta z katalogu głównego gałęzi `main`. Posty na profilach to oddzielna decyzja autora.
