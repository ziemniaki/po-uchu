# Po uchu III

[Instrument koncertowy](https://ziemniaki.github.io/po-uchu/koncert.html)

Osiem minut na trzy syntezatory i generatywną elektronikę stereo. Telefon pracuje bez mikrofonu. Licznik i granice części wyznacza zegar Web Audio. Żaden dźwięk nie wymaga usługi sieciowej podczas wykonania.

| Czas | Prowadzi | Co gra telefon |
| --- | --- | --- |
| 0:00–2:00 | Sebastian Dembski | 14 sekund na wejście Sebastiana, potem centralne, wolno narastające fale szumu w dole pasma. W ustawieniach można dodać jeden dźwięk pedałowy (25–100 Hz). |
| 2:00–4:00 | Jan Skorupa | Krótkie paczki wyładowań, suchych styków i tarcia. Rotujące odstępy 3–2–5–3 oraz podziały pojedynczych przerw na 3, 5 lub 7. Pomiędzy paczkami zostaje miejsce na odpowiedź. |
| 4:00–6:00 | Robert Gogol | Ciągły, cienki rój w szerokim stereo wspiera solówkę Roberta. Muchy i osy mijają uszy, od 4:45 przechodząc w igły laserowe, a od 5:25 w metaliczne, pocięte odbłyski. Filtry górnoprzepustowe usuwają niski środek. Ostatnie dźwięki znikają przed 5:59.45. |
| 6:00–8:00 | Wojtech Malina | Przeciwruch głosu i perkusji. Instrumenty rozwijają się od oszczędnego, ciemnego groovu przy 184 BPM do polirytmii, hardcore i turbo noise-glitch chaosu. Głos przechodzi od rozrzuconych strzępów do całkowicie czystego zdania. Dokładnie 24 sloty. Pauza instrumentów 6:58–7:00 pozostawia głos. Gilotyna o 7:55.2, ostatnia czysta mantra solo od 7:55.5. |

## Telefon Roberta

1. Otwórz aktualny **link do instrumentu** w Safari lub Chrome, przy dostępie do sieci. Kliknij **Przygotuj offline**. Potwierdzeniem jest **Gotowe offline · III**.
2. Włącz tryb samolotowy. Zamknij i ponownie otwórz kartę z tym samym adresem. Sprawdź **Próba stereo** (lewy, prawy, środek) oraz **Ustawienia próby → Od 6:00 · Mantra**.
3. Po otrzymaniu stroju Sebastiana wybierz **Szum i dźwięk pedałowy**, a następnie wpisz częstotliwość. Ustawienie dotyczy wyłącznie pierwszej części i zapisuje się na telefonie. W trybie **Szum basowy** pole częstotliwości jest nieaktywne.
4. **Graj 8:00** uruchamia całość od początku. Zostaw aplikację na ekranie. Po przerwaniu dźwięku przez system wybierz **Wznów dźwięk**, jeśli przycisk się pojawi. **Zatrzymaj** wymaga potwierdzenia podczas koncertu.

Aby powtórzyć konkretną realizację, zapisz numer lub zaznacz **Powtarzaj ten wariant**. Zapasowy plik koncertowy to wariant **261207** z basem szumowym.

## Głos i silnik

Zdanie zostało wyrenderowane w języku polskim syntezatorem Piper z głosem Gosia. W repozytorium pozostaje suchy plik WAV mono. Pierwsze cztery sloty rozbijają go na przemieszane mikrocięcia i stuttery. Sloty 5–9 sklejają chronologiczne fragmenty, sloty 10–16 przywracają całe zdanie i wygaszają artefakty. Sloty 17–24 odtwarzają pełną, suchą próbkę centralnie, bez przetworzeń. Ducking rośnie wraz z czytelnością głosu. Wczesne sloty są celowo fragmentaryczne.

Dziewięć barw perkusyjnych obejmuje dwie stopy, sub-basowy akcent, dwa werble, tick, metaliczne FM, glitch i zgrzyt. Deterministyczne odbicia pomieszczenia są wbudowane w wybrane próbki. Decymacja, kwantyzacja, ring-modulacja, saturacja i panoramowanie zależą od numeru próbki zdarzenia, dzięki czemu render zachowuje ciągłość między blokami. Część II zachowuje wcześniejszy materiał i partyturę.

[Karta modelu i pochodzenie nagrań](https://huggingface.co/rhasspy/piper-voices/blob/main/pl/pl_PL/gosia/medium/MODEL_CARD)

Silnik w music.js renderuje stereofoniczne odcinki przy 44,1 kHz. Wspólna oś czasu zapewnia ciągłość między odcinkami. Aby uruchomić projekt lokalnie, wykonaj w katalogu repozytorium `python3 -m http.server 8000` i otwórz `http://localhost:8000/koncert.html`. Pliki koncertowe, w tym głos, należą do jednego wersjonowanego zestawu w sw.js.
