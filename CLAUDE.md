# Projektnotiz für Claude

Anwesenheits-App „Listen“ einer Wochenendschule. Sie läuft auf GitHub Pages (https://lehrer44.github.io/anwesenheitf/) mit Firebase (Projekt `anwesenheitf`, Spark-Tarif, Firestore in `europe-west3`). Ausführliche Funktionsbeschreibung: `README.md`.

## Zusammenarbeit mit dem Nutzer
- Der Nutzer ist Lehrer und kein Entwickler. Antworten auf Deutsch, einfach erklärt, Schritt für Schritt.
- Arbeitszweig `claude/friendly-allen-b0effp`, immer frisch von `main` aus. Pull Requests nach `main` werden per Squash gemergt, aber **nur, wenn der Nutzer das in dieser Runde ausdrücklich sagt**. Sonst am Ende nachfragen.
- GitHub läuft über `gh api` (REST). Force-Push ist nicht erlaubt. Liegt auf dem Remote-Zweig noch ein alter, bereits gesquashter Stand: `git fetch origin <zweig> && git merge -s ours FETCH_HEAD`, danach normal pushen.
- **Firestore-Regeln werden nicht automatisch veröffentlicht.** Ändert sich `firestore.rules`, veröffentlicht der Nutzer sie selbst über https://console.firebase.google.com/project/anwesenheitf/firestore/rules (Text ersetzen, „Veröffentlichen“). Die Datei per SendUserFile schicken. Regeln möglichst abwärtskompatibel halten und die Reihenfolge abstimmen (Regeln vor oder nach dem Merge).

## Technik
- React 19, TypeScript, Vite 8, Firebase 13 (Auth: E-Mail/Passwort sowie anonym für Klassenlinks). Kein Backend und keine Cloud Functions.
- Kompakter Codestil mit langen Zeilen, wenigen Kommentaren (nur zum „Warum“) und deutschen UI-Texten. Den bestehenden Stil beibehalten.
- **Mobile first:** Die meisten Lehrer nutzen das Smartphone. Geprüft wird bei 320, 360 und 390 px, ohne horizontales Scrollen. Eingabefelder bekommen 16 px Schrift, Dialoge erscheinen auf dem Handy als Bottom-Sheet.
- Schüler- und Lehrernamen sind oft arabisch (`dir="auto"`, Calibri). Der Word-Export ist arabisch und läuft von rechts nach links.

## Wichtige Dateien
- `src/model.ts`: Zustand und alle Aktionen (`mutate`), Terminauswahl (`classSessionChoices`) und zentrale Lehrerliste.
- `src/firebase-data.ts`: Abbildung des Zustands auf Firestore-Dokumente (`documentsFor`). `src/firebase-repository.ts`: Transaktionen der Kursleitung.
- `src/api.ts`: Zugriff für Klassenlinks und den Schul-Link. `src/Root.tsx`: Hash-Navigation zwischen Schul-Link-Seite und App.
- Datenmodell: `courses/{id}` (+ `private/config`, `sessions/{datum}`); `channels/{hash}` je Klassenlink (+ `lessons`, `classbook`); `staff/{hash}` zentrale Lehrerliste (+ `days`); `portals/{hash}` Schul-Link. Der Hash ist SHA-256 des geheimen Tokens und dient als Zugangsberechtigung.
- `src/App.tsx`: Verwaltung und Klassenansicht. `src/SchoolPortal.tsx`: Klassenauswahl mit Häkchen und Statistik. `src/export.ts`: Word-Export.

## Prüfen vor jedem Commit
```sh
npm test                 # Unit-Tests
npm run typecheck:firebase
npm run test:rules       # Firestore-Regeln im Emulator (Java ist vorhanden)
npm run test:auth
npm run build
```
Die GitHub-Action führt dieselben Prüfungen aus und veröffentlicht bei Push auf `main` die Seite.

## Lokale Vorschau mit Demo-Daten
`npm run emulators`, dann `npm run seed:emulator` (gibt Verwaltungs-, Schul- und Klassenlink aus; Login `admin@example.test` / `testtest`), dann `npm run dev:emulator`. Screenshots mit Playwright (vorinstalliert) im Handy-Format, z. B. `devices['iPhone 13']`. Vor `npm run test:rules` laufende Emulatoren beenden, weil die Ports belegt sind.
