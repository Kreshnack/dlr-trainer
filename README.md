# Pilotentest Training

Übungsplattform für die Vorbereitung auf den Eignungstest angehender Piloten. Läuft komplett im Browser (PC und Handy), ohne Konto und ohne Server.

Alle Aufgaben sind **selbst erstellt** und im Stil der bekannten Testbereiche gehalten. Es sind keine Original-Aufgaben des DLR. Das Projekt ist nicht mit dem DLR oder einer Fluggesellschaft verbunden.

## Bedienung

1. Auf der Startseite **Test starten** wählen.
2. Entweder den **kompletten Test** (alle Module nacheinander, ohne Zwischenergebnisse, am Ende Gesamtnote) oder ein **einzelnes Modul** üben.
3. Jedes Modul wird **streng** mit einer Note von **A bis F** bewertet (A ab 92, B ab 82, C ab 70, D ab 55, E ab 40, sonst F). Falsche Antworten kosten Punkte. Im kompletten Test zählen die schwächsten Module für die Gesamtnote stärker, und die Auswertung prüft das Kriterium „A oder B in den Kernbereichen“ (Orientierung an Flugschulen wie EFA).

## Module

Es gibt nur Aufgaben, die laut Bewerberberichten im echten Test vorkommen (inoffiziell, nicht vom DLR bestätigt):

| DLR-Testart | Modul |
|---|---|
| KRN Kopfrechnen | Kopfrechnen (vorgelesen, Ergebnis eintippen) |
| RMS Zahlengedächtnis | Zahlengedächtnis (Ziffern hören, rückwärts nennen) |
| VMC visuelles N-Back | N-Back |
| SKT Dreieckstest | Dreieckstest (Regeln wechseln) |
| PPT Würfelklappen | Würfelnetze |
| WFG Kurvenzählen | Kurvenzählen |
| OWT Uhren lesen | Uhren lesen |
| MIC Instrumentenkoordination | Instrumentenkoordination (Fahrt/Kurs/Höhe halten + Hörregel) |
| TVT Technik/Physik | Physik & Technik (111 Fragen) |
| ENS Englisch | Englisch (110 Fragen) |

## Keine Wiederholungen

- Zufällig erzeugte Aufgaben (Kopfrechnen, Zahlengedächtnis, Würfelnetze, Kurvenzählen, Uhren lesen) werden mit einer „schon gesehen“-Liste abgeglichen.
- Quizfragen kommen erst wieder, wenn alle Fragen der Liste einmal dran waren.

## Würfelnetze

Das Falten der Netze wird mit Drehmatrizen berechnet. Die richtige Antwort ist damit immer korrekt. Ein zweiter, unabhängiger Rechenweg (echte Drehung um die Kanten) prüft dies beim Entwickeln.

## Lokal ausprobieren

```bash
python3 -m http.server 8000
```

Dann `http://localhost:8000` im Browser öffnen. Der Ordner kann auch direkt über GitHub Pages veröffentlicht werden.

## Daten

Ergebnisse und die Liste gesehener Aufgaben liegen im `localStorage` des Browsers (Schlüssel `dlr-trainer-v2`). Sie bleiben pro Gerät und Browser erhalten und werden nirgends hochgeladen.

## Aufbau

- `index.html` – Seitengerüst
- `css/style.css`, `css/modules.css` – Gestaltung (Seite und Übungen)
- `js/core.js` – Hilfsfunktionen, Speicher, Bewertung, Modulverwaltung
- `js/pages.js`, `js/app.js` – Seiten und Navigation
- `js/thumbs.js` – Vorschaubilder der Modul-Karten
- `js/tracker.js` – gemeinsamer Baustein für Tracking und Multitasking
- `js/modules/*.js` – ein Modul pro Datei
- `js/data/*.js` – Fragenlisten für Physik und Englisch
- `img/` – Fotos (Cockpit: StockSnap, Flughafen: Pixabay, jeweils freie Lizenz)
- `fonts/` – Source Sans 3 (SIL Open Font License)

## Zeit pro Aufgabe
Alle Aufgaben haben eine feste Anzahl und eine feste Zeit pro Aufgabe (ohne Antwort geht es automatisch weiter und es gibt keine Punkte):
Kurvenzählen 20 Linien × (5 s ansehen + 5 s antworten + 2 s Countdown, immer 13 Kurven), Dreieckstest 45 × 4 s, Würfelnetze 12 × (5 s Netz + 10 s Antwort), Uhren lesen 12 × (2,8 s Bild + 10 s Eingabe), Physik 15 × 25 s, Englisch 15 × 15 s, N-Back 2-/3-/4-Back mit je 30 Formen.
