# Po uchu II

[Instrument koncertowy](https://ziemniaki.github.io/po-uchu/koncert.html)

Osiem minut na trzy syntezatory i generatywną elektronikę stereo. Telefon pracuje bez mikrofonu. Licznik i granice części wyznacza zegar Web Audio. Żaden dźwięk nie wymaga usługi sieciowej podczas wykonania.

| Czas | Prowadzi | Co gra telefon |
| --- | --- | --- |
| 0:00–2:00 | Sebastian Dembski | 14 sekund na wejście Sebastiana, potem centralne, wolno narastające fale szumu w dole pasma. W ustawieniach można dodać jeden dźwięk pedałowy (25–100 Hz). |
| 2:00–4:00 | Jan Skorupa | Krótkie paczki wyładowań, suchych styków i tarcia. Rotujące odstępy 3–2–5–3 oraz podziały pojedynczych przerw na 3, 5 lub 7. Pomiędzy paczkami zostaje miejsce na odpowiedź. |
| 4:00–6:00 | Robert Gogol | Asymetryczne uderzenia skrzydeł, niestabilna prędkość lotu i mijanki stereo. Kolejne przeloty rozrzedzają cykl skrzydeł, aż każda repetycja uruchamia osobny świergot laserowy. Późniejsze przeloty zostawiają cięte i odwrócone ślady. |
| 6:00–8:00 | Wojtech Malina | Dwadzieścia cztery pełne wypowiedzenia „Siedzimy przy stołach, które mieliśmy przewracać”. Pod spodem łamana perkusja na siatce 192 BPM, krótsze i dłuższe takty, mikroserie oraz fragmenty materiału roju. Pauza 6:45–6:47. Ostatnie zdanie wybrzmiewa samo. |

## Telefon Roberta

1. Otwórz aktualny **link do instrumentu** w Safari lub Chrome, przy dostępie do sieci. Kliknij **Przygotuj offline**. Potwierdzeniem jest **Gotowe offline · II**.
2. Włącz tryb samolotowy. Zamknij i ponownie otwórz kartę z tym samym adresem. Sprawdź **Próba stereo** (lewy, prawy, środek) oraz **Ustawienia próby → Od 6:00 · Mantra**.
3. Po otrzymaniu stroju Sebastiana wybierz **Szum i dźwięk pedałowy**, a następnie wpisz częstotliwość. Ustawienie dotyczy wyłącznie pierwszej części i zapisuje się na telefonie. W trybie **Szum basowy** pole częstotliwości jest nieaktywne.
4. **Graj 8:00** uruchamia całość od początku. Zostaw aplikację na ekranie. Po przerwaniu dźwięku przez system wybierz **Wznów dźwięk**, jeśli przycisk się pojawi. **Zatrzymaj** wymaga potwierdzenia podczas koncertu.

Aby powtórzyć konkretną realizację, zapisz numer lub zaznacz **Powtarzaj ten wariant**. Zapasowy plik koncertowy to wariant **261207** z basem szumowym.

## Głos i silnik

Zdanie zostało wyrenderowane w języku polskim syntezatorem Piper z głosem Gosia. W repozytorium jest jeden suchy plik WAV mono. Syntezator i model językowy nie są instalowane na telefonie. Cała wypowiedź pozostaje pośrodku panoramy. Podczas każdego powtórzenia obwiednia ścisza perkusję, a po ostatniej spółgłosce przywraca jej pełny poziom.

[Karta modelu i pochodzenie nagrań](https://huggingface.co/rhasspy/piper-voices/blob/main/pl/pl_PL/gosia/medium/MODEL_CARD)

Silnik w music.js renderuje stereofoniczne odcinki przy 44,1 kHz. Wspólna oś czasu zapewnia ciągłość między odcinkami. Aby uruchomić projekt lokalnie, wykonaj w katalogu repozytorium `python3 -m http.server 8000` i otwórz `http://localhost:8000/koncert.html`. Pliki koncertowe, w tym głos, należą do jednego wersjonowanego zestawu w sw.js.
