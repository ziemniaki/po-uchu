# Po uchu

[Otwórz instrument koncertowy](https://ziemniaki.github.io/po-uchu/)

Partytura na trzy syntezatory i generatywną elektronikę stereo. Cztery równe części po dwie minuty. Wszystkie dźwięki telefonu powstają z syntezy. Każde wykonanie dostaje numeryczny wariant, który określa mutacje gestów, artykulację i rozkład przestrzenny.

## Przed koncertem

1. Robert otwiera stronę bezpośrednio w Safari lub Chrome, przy dostępie do sieci. Wybiera **Przygotuj offline** i czeka na **Gotowe offline**.
2. Włącza tryb samolotowy, zamyka kartę, otwiera ponownie ten sam adres w tej samej przeglądarce i podłącza telefon do systemu stereo. Jeśli aplikacja ma działać z ekranu początkowego, czynności przygotowawcze i próbę wykonuje z tej ikony.
3. **Próba stereo** podaje kolejno lewy, prawy i środkowy sygnał. Do ustawienia poziomu szczytowego służy **Ustawienia próby → Odsłuch od 6:00**. Odsłuch kończy się po dwóch minutach. Można go zatrzymać wcześniej.
4. **Graj 8:00** uruchamia wykonanie od początku. Zostaw aplikację na ekranie. Po przerwaniu dźwięku przez system użyj przycisku **Wznów dźwięk**, jeśli się pojawi. **Zatrzymaj** wymaga potwierdzenia podczas koncertu.

Aby zachować wykonanie z próby, zapisz numer lub zaznacz **Powtarzaj ten wariant**. Numer zapasowego nagrania to **261207**. Wpisanie go i zaznaczenie powtarzania odtwarza tę samą partyturę.

| Czas | Prowadzenie | Partia telefonu |
| --- | --- | --- |
| 0:00–2:00 | Sebastian Dembski | 14 sekund ciszy, pięć rozproszonych fraz. Dwa drewniane impulsy i opadający rezonans. |
| 2:00–4:00 | Jan Skorupa | Dziedziczone warianty, krótkie powtórzenia i luki na odpowiedź. |
| 4:00–6:00 | Robert Gogol | Lewy atak, prawa odpowiedź formantowa. Ostatnia para pozostaje otwarta. |
| 6:00–8:00 | Wojtech Malina | Rezonans w stereo, łamany rytm, bas i ziarna. Cisza 6:45–6:47. O 7:50 wraca para stuknięć, trzeci dźwięk należy do tria. |

## Uruchomienie lokalne

W katalogu repozytorium wykonaj `python3 -m http.server 8000`, a następnie otwórz `http://localhost:8000/`. Na urządzeniu koncertowym użyj adresu HTTPS GitHub Pages. Zapis offline obejmuje interfejs, syntezator i kod wykonawczy.

## Budowa

- `music.js` generuje z podanego ziarna listę zdarzeń i źródłowe przebiegi. Silnik renderuje stereo w odcinkach o wspólnej osi czasu, przy 44,1 kHz.
- `stage.js` planuje bufory z wyprzedzeniem według zegara Web Audio. Ten sam zegar wyznacza wskazania pulpitu i koniec po 480 sekundach.
- `sw.js` zapisuje wszystkie zasoby wymagane do ponownego otwarcia. Przy zmianie aplikacji zmień identyfikator wersji pamięci podręcznej w obu plikach.
