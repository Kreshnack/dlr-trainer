# DLR Trainer

Übungsseite für die Vorbereitung auf den DLR-Eignungstest (Pilot). Läuft komplett im Browser, am PC und am Handy, ohne Konto und ohne Server.

Alle Aufgaben sind **selbst erstellt** und im Stil der bekannten Testbereiche gehalten. Es sind keine Original-Aufgaben des DLR. Das Projekt ist nicht mit dem DLR verbunden.

## Übungen

| Übung | Status |
|---|---|
| Kopfrechnen (3 Stufen, 1–3 Min.) | fertig |
| Merkfähigkeit (Zahlenfolgen vor-/rückwärts) | fertig |
| Konzentration | geplant |
| Tracking | geplant |
| Multitasking | geplant |
| Räumliches Denken | geplant |
| Physik & Technik | geplant |
| Englisch (Aviation) | geplant |

## Lokal öffnen

`index.html` per Doppelklick im Browser öffnen.

## Ergebnisse

Werden im `localStorage` des Browsers gespeichert (Schlüssel `dlr-trainer-v1`). Sie bleiben pro Browser und Gerät erhalten und werden nirgends hochgeladen.

## Aufbau

- `index.html` – Seitengerüst
- `css/style.css` – dunkles Cockpit-Design
- `js/storage.js` – Ergebnisse speichern
- `js/app.js` – Startseite und Navigation
- `js/kopfrechnen.js` – Übung Kopfrechnen
- `js/merkfaehigkeit.js` – Übung Merkfähigkeit (jede weitere Übung bekommt eine eigene Datei)
