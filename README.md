# Kursblick / Anwesenheitsapp – Firebase Spark

Einfache Anwesenheitsverwaltung: Klassenleitung öffnet einen geheimen Klassenlink, prüft alle Namen und sendet die Anwesenheit. Die Kursleitung sieht die Meldungen unmittelbar und kann eine Word-Datei auf den eigenen Rechner herunterladen.

React, TypeScript und Vite laufen auf GitHub Pages. Firebase Authentication und Cloud Firestore **Standard** bilden das Backend. Beim Anlegen wählt die Kursleitung die Klassenanzahl selbst (0 bis 30); es gibt keine voreingestellte Anzahl. Weitere Klassen lassen sich später über „Neue Klasse“ hinzufügen und über das Papierkorbsymbol nach Bestätigung entfernen. Jede Kursleitung sieht ausschließlich ihre eigenen Kurse; eine Person kann mehrere Kurse führen. Andere Verantwortliche registrieren eigene Konten und legen eigene Kurse an. Gezielt freigeschaltete Administratoren können sämtliche Kurse gemeinsam verwalten. Eine normale Registrierung vergibt keine Administratorrechte.

Im Browser-Tab heißt die App **Listen**. Die Anwendung wird für eine einzige Schule genutzt: Die Verwaltung öffnet die vorhandene Liste direkt; eine Listenauswahl erscheint nur, falls ein Konto ausnahmsweise mehrere Listen hat. Ohne Liste erscheint die Ersteinrichtung mit dem Dialog zum Anlegen.

## Navigation und Anwesenheitsliste

In der Kopfzeile der Verwaltung stehen dauerhaft die Seiten **Tabelle**, **Links** und **Anmeldungen**, rechts Online-Status und Abmelden (auf dem Handy nur als Symbole). Eine Seitenleiste oder ein aufklappbares Menü gibt es nicht mehr; die frühere Seite **Übersicht** entfällt, weil Lehrer- und Schülerzahlen in der Klassenauswahl des Schul-Links zu sehen sind.

Die Anwesenheitstabelle wird von rechts nach links gelesen. Die Terminspalten sind schmal (auf dem Handy etwa vier neben den Namen): Kopf mit Wochentag und Datum (auf dem Handy ohne Jahr), Zellen als farbige Felder mit ✓ (anwesend), ✗ (abwesend) oder E (entschuldigt); Bei ausgefallenen Terminen steht das Datum im Spaltenkopf in Rot und in den Zellen klein „Ausfall“ (alle Spaltenköpfe bleiben gleich hoch, den Grund zeigt der Hinweistext); „–“ steht für Schüler, die an diesem Termin noch nicht in der Liste standen. **Korrekturen:** Ein Tipp auf ein Kästchen öffnet **Anwesenheit ändern** mit Schülername und Datum; dort lässt sich der Eintrag auf Anwesend, Abwesend oder Nicht gemeldet setzen (ältere Einträge „entschuldigt“ werden weiter als E angezeigt). Auch der Strich „–“ eines Schülers, der erst später in die Liste aufgenommen wurde, ist antippbar: Mit Anwesend oder Abwesend wird er für diesen vergangenen Termin nachgetragen. Heutige und kommende Termine übernehmen neue Schüler automatisch aus der Klassenliste. Das geht in der Verwaltung für jeden Termin, auch weit zurückliegende, und wird sofort gespeichert (Verklicken im Schul-Link korrigieren). Der Schul-Link bleibt auf die letzten Termine beschränkt; ausgefallene Termine lassen sich nicht ändern. Die Tabelle nutzt auch im Querformat die volle Breite des Handys (mit Abstand zur Kamera-Aussparung). Reihenfolge: Nummer (je Klasse ab 1), rechtsbündiger Schülername, anschließend Termine vom frühesten rechts bis zum spätesten links. Nummern und Namen bleiben beim horizontalen Scrollen am rechten Rand sichtbar; die Beschriftung der durchgehenden Klassenkopfzeile bleibt links sichtbar. Neue spätere Termine erscheinen links. Auch ohne Termin zeigt die Tabelle die vorhandenen Schüler mit einer leeren Terminspalte und der Aktion „Termin anlegen“. Die Tabelle scrollt vertikal mit der Seite und ist nicht mehr auf eine eigene Kachelhöhe begrenzt; horizontal bleibt sie scrollbar.

Über das Zahnrad am rechten Rand jeder Klassenzeile öffnet sich „Bearbeiten“. Daneben steht **Anzahl x**, während der Klassenname links bleibt. Namen lassen sich direkt ändern; links daneben stehen Löschen, Klassenauswahl und die Pfeile für die Reihenfolge. „Speichern“ übernimmt alle Änderungen gemeinsam. Zwischenzeitlich geänderte Schülerlisten werden nicht überschrieben. Verantwortliche und Helfer erscheinen in der Tabelle fett und dunkelblau. Ihre Klassenzuordnung wird weiterhin unter „Links“ verwaltet. Die separate Verwaltungsspalte entfällt. Neue Schüler werden über den Button in der Werkzeugzeile im Dialog **Hinzufügen** mit den Feldern **Namen** und **Zuordnung** erfasst; **Ohne** bedeutet ohne Klasse.

Über einen Klick auf das Datum lässt sich der Termin verwalten. **Termin löschen** entfernt nach Bestätigung den Termin und sämtliche zugehörigen Anwesenheits- und Klassenmeldungen atomar; die übrigen Termine, Klassen und Schüler bleiben erhalten. **Tag zurücksetzen** behält weiterhin den Termin bei.

**Termin anlegen** öffnet einen Kalender mit Mehrfachauswahl. Tage lassen sich einzeln an- und abwählen; die Auswahl bleibt beim Wechsel von Monat oder Jahr erhalten. Bereits angelegte Tage sind markiert und können nicht erneut angelegt werden. **Speichern** legt alle ausgewählten Termine gemeinsam mit jeweils einer eigenen Kopie der aktuellen aktiven Schülerliste an. So lassen sich beispielsweise 30 wöchentliche Termine über mehrere Monate vorbereiten.

Über **Termine löschen** in der Werkzeugzeile oder **Mehrere Termine löschen** im einzelnen Unterrichtstermin öffnet sich die gemeinsame Lösch-Auswahl. Dort sind nur bestehende Termine auswählbar. **Vergangene auswählen** markiert alle Termine vor dem heutigen Berliner Datum; **Alle auswählen** markiert auch heutige und zukünftige Termine. Einzelne ausgewählte Tage lassen sich wieder abwählen. Nach einer Bestätigung werden die ausgewählten Termine einschließlich aller Anwesenheiten und Klassenmeldungen in einem Schritt entfernt; die übrigen Termine bleiben erhalten. Die Word-Datei sollte bei Bedarf vorher exportiert werden. Ungültige, doppelte oder zwischenzeitlich veränderte Auswahlen werden ohne Teiländerungen abgelehnt. Die vorhandene Grenze von 400 geänderten Firestore-Dokumenten pro Speichervorgang bleibt erhalten; bei sehr großen Auswahlen müssen weniger Termine gewählt werden.

In der kompakten Klassenansicht sind Namen rechtsbündig. Für noch nicht erfasste Schüler ist im Formular „abwesend“ vorausgewählt; vorhandene gespeicherte Status bleiben erhalten. Erst **Senden** speichert die Meldung. Der Sammelbutton „Alle anwesend“ entfällt. Namen in der Tabelle, Klassenkachel und Meldungsansicht verwenden bevorzugt Calibri (mit System-Ersatzschrift, falls die Schrift auf dem Gerät fehlt).

## Klassenbuch

In der Klassenansicht stehen oben Klassenname und Termin (z. B. „Di 15.12.26“), darunter **Klassenbuch** und rechts daneben das Häuschen, das zur Klassenauswahl des Schul-Links zurückführt (ersetzt „Andere Klasse“). Eine eigene Terminauswahl gibt es in der Klasse nicht mehr: Der Termin wird in der Klassenauswahl gewählt; ohne Wahl gilt der aktuelle Termin. Das **Klassenbuch** zeigt die Einträge und oben **Hinzufügen** für einen neuen Eintrag. Die Lehrer-Anwesenheit liegt in der Klassenauswahl des Schul-Links (siehe unten). Ein Eintrag besteht aus Datum, den Fächern **Qur’an**, **Islamische Bildung** und **Arabisch** sowie **Bemerkungen**; die Textfelder sind mehrzeilig (je höchstens 2.000 Zeichen), mindestens ein Feld muss ausgefüllt sein. Bemerkungen erscheinen im Klassenbuch nur, wenn etwas eingetragen wurde. Einträge gehören immer zu angelegten Terminen der Klasse – vergangenen wie zukünftigen (im Kalender grün umrandet). Vorausgewählt ist der heutige Termin, sonst der letzte vergangene, sonst der nächste. Zukünftige Termine erlauben, dass z. B. eine Lehrkraft, die fehlen wird, den Stoff für die Vertretung vorab einträgt. Bereits vorhandene Einträge an anderen Tagen bleiben bearbeitbar. Tage mit vorhandenem Eintrag tragen einen Punkt.

Pro Klasse und Tag gibt es genau einen Eintrag. Wird ein Tag mit vorhandenem Eintrag gewählt, lädt das Formular diesen Eintrag; **Speichern** ersetzt ihn, **Löschen** entfernt ihn nach Bestätigung. Hat jemand anderes den Eintrag zwischenzeitlich geändert, wird ohne Überschreiben abgelehnt. Das Klassenbuch listet die Einträge mit dem neuesten Datum oben, zunächst zugeklappt; ein Klick auf das Datum klappt die Fächer auf. Die Symbole in der zugeklappten Zeile zeigen, welche Fächer ausgefüllt sind; **Bearbeiten** öffnet den Eintrag erneut.

Die Kursleitung sieht unter **Links** über **Klassenbuch** die Einträge jeder Klasse nur lesend. Gespeichert wird unter `channels/{hash}/classbook/{datum}`. Beim **Link erneuern** wandern die Einträge in derselben Transaktion zum neuen Link; der alte Link verliert sofort den Zugriff. **Klasse löschen** und das Löschen einer Liste entfernen auch das zugehörige Klassenbuch. Eine automatische Verkleinerung der Klassenanzahl wird abgelehnt, solange eine betroffene Klasse Einträge hat.

### Lehrer-Anwesenheit und Lehrerliste

Die Kursleitung pflegt unter **Links** in der Liste **Lehrer** eine zentrale Lehrerliste (höchstens 300 Namen): **Neuer Lehrer** fügt einen Namen hinzu, der Stift ändert ihn, der Papierkorb entfernt ihn nach Bestätigung. Jede Änderung wird sofort gespeichert; frühere Anwesenheiten bleiben erhalten. Lehrer sind keiner Klasse fest zugeordnet, weil alle Lehrer gemeinsam verwalten und sich gegenseitig vertreten.

In der Klassenansicht stehen nur Schüler in der Anwesenheitsliste. Die Schaltfläche **Lehrer** in der Klassenauswahl des Schul-Links öffnet für den dort gewählten Termin alle Lehrer der Liste in alphabetischer Reihenfolge; dort trägt man sich als anwesend ein. So finden auch Vertretungen ihren Namen. Die Lehrerliste ist für alle Klassen dieselbe: Jeder kann jeden Lehrer markieren, nicht gemeldete Lehrer gelten als abwesend, und jede Lehrkraft zählt pro Termin einmal – auch wenn sie in mehreren Klassen unterrichtet. Gesendet werden nur geänderte Einträge, sodass gleichzeitige Meldungen aus mehreren Klassen zusammengeführt werden. Die Lehrer-Meldung ändert den Meldestatus der Klassen nicht. **Verlauf** oben im Fenster öffnet eine reine Anzeige aller vergangenen Termine, an denen die Lehrer-Anwesenheit gesendet wurde (ohne ausgefallene Termine): eine kompakte Tabelle mit ✓/✗ je Lehrer und Termin, neueste Termine direkt neben den Namen, und der Summe „anwesend von gesendeten Terminen“. Wer an einem Termin noch nicht in der Lehrerliste stand, erhält „–“.

Gespeichert wird unter `staff/{hash}` (Namen; das Feld `lehrer` bleibt aus Kompatibilitätsgründen leer) und `staff/{hash}/days/{datum}` (Markierungen); jeder Klassenlink kennt den Hash. Beim ersten Öffnen durch die Kursleitung werden bestehende Listen umgestellt: Die Lehrerliste entsteht aus den bisherigen L1/L2, vorhandene Anwesend-Meldungen von heute, den beiden letzten und allen zukünftigen Terminen werden übernommen.

### Schul-Link

Unter **Links** steht oben der **Schul-Link**. Er öffnet die Klassenauswahl mit allen Klassen; nach der Wahl erscheint die bekannte Klassenansicht mit **Andere Klasse** zum Wechseln (ohne Neuladen der Seite). Wer den Schul-Link hat, erreicht jede Klasse. **Link erneuern** macht den bisherigen Schul-Link sofort ungültig; die Lehrer-Markierungen bleiben erhalten. Die einzelnen Klassenlinks funktionieren weiterhin.

In der Kopfzeile der Klassenauswahl steht links der Listenname, rechts die Schaltfläche **Lehrer** (Lehrer-Anwesenheit mit **Verlauf**) und die **Terminauswahl**: der aktuelle Termin (der letzte bis heute), die drei davor und die drei danach, als „Sa 19.12.26“. Die Klassen zeigen den Stand des gewählten Termins: Häkchen mit „anwesend/gesamt“ für gesendete Klassen, „offen“ für noch nicht gesendete (nur bis heute), „Ausfall“ bei ausgefallenem Unterricht. So lassen sich auch vergangene Termine zwischen den Klassen vergleichen. Wer eine Klasse öffnet, arbeitet dort mit dem gewählten Termin (URL-Parameter `date`); das Häuschen und **Senden** führen mit diesem Termin zur Klassenauswahl zurück, nach dem Senden mit einer Bestätigung. Ohne ausdrückliche Wahl gilt der aktuelle Termin; am Tag des nächsten Termins beginnen alle Klassen wieder ohne Häkchen – es muss nichts zurückgesetzt werden.

Die Statistik bleibt von der Terminauswahl unberührt: Neben der Klassenliste (auf dem Handy darunter) zeigt **Statistik** für alle Lehrer die letzten zehn Termine bis heute, den aktuellsten oben: Datum, anwesende Lehrer und anwesende Schüler aller Klassen. Ausgefallene Termine stehen als „Ausfall“ da. Gelesen werden je Klasse nur die letzten zehn Termine und für den gewählten Termin je Klasse ein Dokument; die Lehrerliste mit ihren Termintagen liefert die Terminauswahl.

In der Klassenansicht zählt **anwesend** oben und in der festen Leiste unten live mit (z. B. 23/37), während die Liste geprüft wird.

### Handy

Die Oberfläche ist für Smartphones ausgelegt: Dialoge öffnen als Blatt von unten mit stets erreichbaren Schaltflächen, Eingabefelder nutzen 16 px Schrift (kein automatisches Hineinzoomen auf iPhones), Schaltflächen sind mindestens 44 px hoch, und feste Leisten berücksichtigen den unteren Bildschirmrand. In der Klassenansicht stehen auf dem Handy Anwesenheitszahl, **Klassenbuch** und das Häuschen in einer Zeile; bis 360 px Breite zeigt der Klassenbuch-Button nur sein Symbol. Auswahllisten mit vorgegebenen Terminen (Klassenauswahl des Schul-Links, Übersicht der Verwaltung) sind eigene Listen statt nativer Auswahlfelder: Ein Tippen auf einen Termin schließt die Liste sofort (auf dem iPhone ohne „Fertig“), und das Feld ist nur so breit wie der gewählte Termin. Kalender zur freien Datumswahl bleiben unverändert. Alle Sende-Schaltflächen heißen **Senden**.

### Lokale Vorschau mit Emulatoren

```sh
npm run emulators        # Auth und Firestore lokal (Projekt demo-kursblick)
npm run seed:emulator    # Demo-Schule anlegen; gibt Verwaltung, Schul-Link und Klassenlink aus
npm run dev:emulator     # App gegen die Emulatoren starten
```
Der Emulator-Modus berührt das echte Firebase-Projekt nicht; die Veröffentlichung lehnt ihn ab.

## Anmeldung von Kindern und Kontaktdaten

**Kind anmelden** steht im Schul-Link unter der Klassenliste. Jeder Lehrer kann damit eine Familie anmelden: pro Kind Vorname, Nachname, Geschlecht, Geburtstag (drei einfache Listen für Tag, Monat und Jahr statt Kalender; das Alter wird darunter berechnet) und Klasse. Anmelden kann man ab 5 Jahren, nach oben gibt es keine Grenze (auch Erwachsenenkurse); mit **Weiteres Kind hinzufügen** kommen Geschwister in derselben Anmeldung dazu (höchstens zehn). Für die Familie folgen Namen der Eltern, Telefonnummern (mehrere, jeweils mit „wer“, z. B. Mutter) sowie Straße, Postleitzahl und Ort. Beim Tippen der Straße schlägt das Formular Berliner Adressen vor (Photon/OpenStreetMap von komoot; gesendet wird nur der getippte Adressteil); ein Tipp auf einen Vorschlag füllt Straße, Hausnummer, PLZ und Ort aus. Ohne Vorschlag kann man die Adresse weiterhin selbst eintippen; Ort ist mit „Berlin“ vorbelegt. Am Ende stehen die Einwilligungserklärung und ein Unterschriftsfeld; die Eltern unterschreiben mit dem Finger auf dem Handy. **Senden** ist erst mit Unterschrift möglich. Die Erklärung nennt Zweck, Verzicht auf Weitergabe und Missbrauch, den Speicherort (Google Firebase, Frankfurt am Main), die Löschung beim Verlassen der Schule, die Einwilligung zur Speicherung und Nutzung im Notfall sowie das Widerrufsrecht. Der unterschriebene Text wird mit der Anmeldung gespeichert.

Der Schul-Link kann Anmeldungen nur **senden**, nicht lesen. In der Verwaltung zeigt der Reiter **Anmeldungen** (mit Anzahl) alle neuen Anmeldungen mit Kindern, Eltern, Telefonnummern, Adresse und Unterschrift. Die Klasse lässt sich je Kind noch ändern. **Übernehmen** (oder **Alle übernehmen**) trägt die Kinder in ihre Klassen ein und legt die Kontaktdaten an; **Löschen** verwirft eine Anmeldung. In der Tabelle öffnet ein Tipp auf den Namen eines Schülers **Kontaktdaten**: Vor- und Nachname, Geschlecht, Geburtstag, Eltern, Telefonnummern und Adresse lassen sich bearbeiten, auch für bestehende Schüler (der bisherige Name wird beim ersten Öffnen in Vor- und Nachname aufgeteilt). Jedes Feld darf dabei leer bleiben, damit sich bestehende Schüler Schritt für Schritt ergänzen lassen (z. B. nur eine Telefonnummer, nur ein Elternteil oder nur die Geschwister); geprüft wird nur, was eingetragen ist. Eltern, Telefonnummern und Adresse gehören zur Familie und gelten für Geschwister mit. Im Bereich **Geschwister** des Kontaktfensters lassen sich bestehende Schüler nachträglich verbinden: **Geschwister hinzufügen** öffnet eine durchsuchbare Liste aller Schüler (mehrere ankreuzbar); beim Speichern gelten die Familiendaten für alle. Hat ein angekreuztes Kind schon eigene Kontaktdaten, fragt die App vorher nach. Das ✕ löst ein Kind wieder aus der Familie; es behält eine Kopie der Kontaktdaten. Ein Tipp auf ein Geschwisterkind öffnet dessen Kontaktdaten. Hinter dem Namen steht bei Geschwistern ein Familien-Symbol mit der Zahl der Geschwister an der Schule (Verwaltung und Klassenansichten). Die Tabelle zeigt Vor- und Nachnamen zusammen, dahinter in Klammern das Alter (in der Tabelle der Verwaltung und in den Klassenansichten). Dafür steht der Geburtstag zusätzlich beim Schüler in der Kursliste.

Für Notfälle tippen Lehrer in der Klassenansicht des Schul-Links auf den Namen eines Kindes: Das Fenster zeigt die Geschwister mit Klasse und Alter, alle Telefonnummern (jede zum Anrufen antippbar) und die Adresse. Alle übrigen Daten sieht nur die Verwaltung. Wird ein Schüler dauerhaft gelöscht, werden auch seine Kontaktdaten gelöscht (die Familie mit dem letzten Kind); beim Löschen der ganzen Liste ebenso. Archivieren behält die Daten. Beim Erneuern des Schul-Links werden die Notfallkontakte auf den neuen Link übertragen.

Datenmodell: `registrations/{id}` (vom Schul-Link nur anlegbar, Lesen und Löschen nur durch die Verwaltung), `courses/{id}/families/{id}` (nur Verwaltung) und `portals/{hash}/emergency/{schüler}` (Telefonnummern, eine pro Zeile, Adresse und Geschwister mit Klasse und Geburtstag; der Schul-Link darf einzelne Einträge lesen). Kontaktdaten stehen nie im Kurszustand, den die Klassenlinks erhalten.

## Word-Export

**Word** in der Werkzeugzeile der Tabelle öffnet einen Dialog mit zwei Exporten. **Anwesenheiten** erzeugt eine `.docx`-Datei nach der Schulvorlage: arabisch und von rechts nach links, Titel „جدول حضور الطلاب والمدرسين“, Spalten اليوم (Wochentag), التاريخ (Datum), الطلاب (anwesende Schüler, fett) und المدرسون (anwesende Lehrer, jeder einmal gezählt; die Überschrift enthält keine Zahl mehr). Kopfzeile grau, Zeilen abwechselnd hellgrau, A4 hoch. Bis 36 Termine steht eine Tabelle auf der Seite; bei mehr Terminen stehen zwei Tabellen nebeneinander (frühere Termine rechts), höchstens 72 Termine pro Seite, gleichmäßig auf beide Tabellen verteilt. Zukünftige Termine erscheinen ohne Zahlen, ausgefallene Termine mit „ملغى“. **Alle Termine** (vorausgewählt) exportiert alles; mit Von/Bis lässt sich der Zeitraum eingrenzen.

**Schülerliste** erzeugt eine einfache Namensliste im selben Stil: eine Klasse pro Seite mit dem Klassennamen als Überschrift und einer Tabelle aus den Spalten الرقم (Nummer, rechts) und الاسم (Name). Die Nummern laufen über alle Spalten und Seiten einer Klasse weiter, die letzte Nummer ist also die Anzahl der Schüler auf der Liste. Passen die Namen nicht in die Seitenhöhe (36 pro Spalte), kommen weitere Spalten daneben (höchstens drei pro Seite, gleichmäßig verteilt), danach eine weitere Seite. Wählbar sind eine Klasse oder **Alle Klassen** sowie **Mindestens so oft anwesend**: Nur Schüler mit so vielen Anwesenheiten (ausgefallene Termine zählen nicht) erscheinen auf der Liste; 0 nimmt alle Schüler der Klasse auf. Bei **Alle Klassen** steht ganz oben auf der ersten Seite eine eigene Übersichtstabelle: rechts المجموع mit der Gesamtzahl der exportierten Schüler, links daneben jede Klasse mit ihrer Anzahl (bei mehr als acht Klassen in weiteren Zeilen). Direkt darunter folgt die erste Klasse.

## Kompakte Verwaltung

Die Kursauswahl und die Aktionen der jeweiligen Ansicht stehen in einer gemeinsamen Werkzeugzeile. Die Anwesenheitsliste zeigt Meldungen ohne bearbeitbare Auswahlfelder: grün für anwesend, rot für abwesend und blau für entschuldigt. Klassenname, Anzahl und Zahnrad bleiben beim horizontalen Scrollen sichtbar. 

### Links: Schul-Link, Klassen und Lehrer

Die Seite **Links** zeigt oben die Kachel **Schul-Link** und darunter zwei kompakte Listen: **Klassen** und **Lehrer** (auf großen Bildschirmen nebeneinander, auf dem Handy untereinander). Einzelne Klassenlinks werden nicht mehr verteilt; alle Lehrer verwenden den gemeinsamen Schul-Link. Technisch hat jede Klasse weiterhin einen geheimen Kanal, über den der Schul-Link die Klasse öffnet.

In der Klassenliste legt **Neue Klasse** eine Klasse an; je Klasse öffnet das Buch das Klassenbuch (nur lesend), der Stift ändert den Namen und der Papierkorb entfernt die Klasse nach Bestätigung. Der Dialog erklärt die Folgen: Schüler bleiben unter „Ohne Klasse“ im Kurs, historische Termine und Anwesenheiten bleiben erhalten. Heutige und zukünftige Zuteilungen werden aufgehoben; der Kanal der Klasse und ihre Meldemöglichkeit werden entfernt. Die Löschung erfolgt atomar über die bestehende Firebase-Transaktion. Interne Datenfelder und URL-Parameter behalten ihre bisherigen Namen, damit bestehende Klassenlinks funktionieren.

## Stand und Freischaltung

Diese unabhängige Installation verwendet das Firebase-Projekt **anwesenheitf** (`anwesenheitf`) mit eigener Authentication und eigener Firestore-Datenbank im Spark-Tarif. Firestore Standard liegt in Frankfurt (`europe-west3`). Website: https://lehrer44.github.io/anwesenheitf/ . Das Repository wurde aus Lehrer44/anwesenheitsapp einschließlich Git-Historie kopiert; die Betriebsdaten und Benutzerkonten werden nicht übernommen. Das erste Administratorkonto wird nach seiner Registrierung gezielt im neuen Projekt freigeschaltet.

Im eigenen Firebase-Projekt sind E-Mail/Passwort und anonyme Anmeldung aktiviert, die Website-Domain ist freigegeben und die vorhandenen Firestore-Regeln und Indexausnahmen sind veröffentlicht. Der Standard-Mailversand verwendet deutsche Nachrichten mit dem Anzeigenamen Listen. Es werden keine Schülerlisten oder Konten aus der ursprünglichen Schule importiert. Vor jeder Veröffentlichung prüft der Build die feste Zuordnung zu diesem Firebase-Projekt.

Für dieses Projekt ist die Einrichtung abgeschlossen. Für ein anderes Zielprojekt:

1. Ein Firebase-Projekt im kostenlosen **Spark**-Tarif erstellen. Kein Abrechnungskonto verknüpfen; weder Blaze noch ein befristetes Guthaben wird benötigt.
2. Eine Web-App registrieren. Die vier öffentlichen Konfigurationswerte in `src/firebase-config.json` übernehmen; keine Admin-Zugangsdaten verwenden.
3. Cloud Firestore **Standard edition** in einer passenden europäischen Region erstellen. Die Region vor der Erstellung bewusst wählen. Mit gesperrten Regeln beginnen.
4. Unter Authentication E-Mail/Passwort und anonyme Anmeldung aktivieren. `lehrer44.github.io` als autorisierte Domain hinzufügen; für lokale Entwicklung zusätzlich `localhost`.
5. Die geprüften Regeln und Indexausnahmen bereitstellen:
   ```sh
   npx -y firebase-tools@latest login
   npx -y firebase-tools@latest deploy --only firestore:rules,firestore:indexes --project DEINE_PROJEKT_ID
   ```
6. Die eingecheckte öffentliche Webkonfiguration wird automatisch verwendet. Optional kann ein vollständiger Satz GitHub-Actions-Variablen ein anderes Projekt auswählen:
   - `VITE_FIREBASE_API_KEY`
   - `VITE_FIREBASE_AUTH_DOMAIN`
   - `VITE_FIREBASE_PROJECT_ID`
   - `VITE_FIREBASE_APP_ID`
   Teilweise gesetzte Variablen werden abgelehnt, damit keine Konfiguration verschiedener Projekte vermischt wird.
7. Kursleitungs-Konto erstellen und E-Mail bestätigen oder das konkrete Administratorkonto ausdrücklich manuell freigeben (siehe unten). Beim ersten Login wird kein Kurs automatisch angelegt. Name und Klassenanzahl werden im Anlegedialog gewählt.
8. Anwendung und Klassenmeldungen prüfen, auf GitHub Pages veröffentlichen und die zu diesem Projekt gehörenden Klassenlinks verteilen.

Die Firebase-Webkonfiguration darf im Browser sichtbar sein. **Service-Account-Schlüssel, Admin-SDK-Zugangsdaten und Supabase-Service-Role-Keys gehören niemals in VITE-Variablen, Repository-Dateien oder Actions-Logs.** Es gibt keinen automatischen Rückgriff auf das bisherige Supabase-Projekt.

## Kostenloser Betrieb

Die Anwendung verwendet keine Cloud Functions, kein Cloud Storage, keinen Dateiupload, keinen kostenpflichtigen Auth-Anbieter und kein Firebase App Hosting. Die Word-Datei wird im Browser erzeugt und nur lokal heruntergeladen.

Spark hat feste Nutzungskontingente. Für Firestore Standard sind dies derzeit 1 GiB Daten, 50.000 Lesevorgänge und 20.000 Schreibvorgänge pro Tag. Die Kontingente gelten für alle Kurse des Projekts zusammen. Wenige Klassen und Kursleitungen sind ein kleiner Anwendungsfall; die tatsächliche Nutzung muss nach der Einrichtung geprüft werden. Firebase garantiert mit Spark keine unbegrenzte Verfügbarkeit. Eine mit Supabase vergleichbare Sieben-Tage-Inaktivitätspause ist für Firestore nicht dokumentiert.

Die Ansichten verwenden Echtzeit-Abonnements statt 20-Sekunden-Polling. Beim Öffnen wird die Kurshistorie geladen; Bearbeitungen der Kursleitung lesen den betroffenen Kurs im Rahmen einer Transaktion erneut. Sehr große Historien benötigen später eine Archivierung/gezieltere Abfragen. Einzelne Aktionen sind auf 400 geänderte Dokumente und Dokumente vorsorglich auf etwa 850 kB begrenzt; vor Überschreitung wird ohne Teiländerungen abgebrochen.

Aktuelle Bedingungen: https://firebase.google.com/pricing und https://firebase.google.com/docs/projects/billing/firebase-pricing-plans

## Gemeinsame Administratoren

### Registrierung und E-Mail-Bestätigung

Die Registrierung verwendet weiterhin ausschließlich E-Mail und Passwort. Nach dem Anlegen bleibt ein noch unbestätigtes Konto in der Ansicht **E-Mail bestätigen**. Es besitzt weiterhin keinen Datenzugriff. **Bestätigungsmail erneut senden** fordert eine weitere Mail an; zwischen Versandversuchen gilt in der Maske eine Pause von 60 Sekunden, zusätzlich zu den Firebase-Limits. **Bestätigung prüfen** lädt das Benutzerprofil und ein frisches Token nach. Erst die tatsächlich bestätigte E-Mail oder die bereits bestehende ausdrückliche Administratorfreigabe schaltet den Zugang frei. Die Prüfung öffnet die Listen ohne erneute Registrierung.

Wenn der Mailversand fehlschlägt, erklärt die Maske, dass das Konto trotzdem angelegt wurde. Eine erneute Registrierung mit derselben Adresse und dem bisherigen korrekten Passwort setzt die Anmeldung fort. Normales Anmelden verschickt nicht bei jedem Versuch automatisch eine weitere Bestätigungsmail. Auch nach einem Neuladen lässt sich der Bestätigungsablauf fortsetzen. Die Maske verlinkt Hinweise für Junk-E-Mail und sichere Absender in Outlook. Für das Projekt ist der Standardabsender `noreply@anwesenheitf.firebaseapp.com`.

Deutschsprachige Bestätigungs- und Passwortmails verwenden eine Rückkehr-Adresse zur App ohne Klassenlink-Token. `scripts/configure-auth-email.cjs --project PROJEKT-ID` zeigt die vorgesehenen Mail-Metadaten an; mit `--apply` setzt der angemeldete Firebase-Projektzugang ausschließlich Sprache, Anzeigename **Listen** und eine vollständige Reply-To-Adresse für den Firebase-Standardversand. Provider, SMTP-Zugangsdaten, Benutzer und Rollen werden dabei nicht geändert. Die SMTP-Zustellung in fremde Postfächer lässt sich dadurch nicht garantieren. Bei fortgesetzten Zustellproblemen sind der empfangende Maildienst oder ein eigener SMTP-Versand zu prüfen; eine unbestätigte Adresse wird nicht als verifiziert ausgegeben.

`npm run test:auth` prüft Registrierung, erneuten Versand, das Einlösen eines echten Emulator-Bestätigungscodes, Versandfehler und die bestehende Administrator-Ausnahme im Firebase-Auth-Emulator mit einem isolierten Demo-Projekt. Die Firestore-Regeln und ihre Tests sichern unverändert den Datenzugriff.

Jede Person registriert auf der App-Seite ihr eigenes Konto und bestätigt ihre E-Mail-Adresse. Die drei vorgesehenen Administratoren erhalten einmalig über einen vertrauenswürdigen Projektzugang das Firebase-Auth-Custom-Claim `administrator: true`. Dafür dient das Admin SDK oder die Firebase CLI-Funktion zur Claims-Verwaltung; niemals der Browsercode. Vorhandene andere Claims müssen erhalten bleiben. Keine E-Mail-Adressen oder Rollenlisten im Frontend hinterlegen. Nach der Freischaltung neu anmelden oder die App neu laden; die Kursauswahl fordert ein frisches ID-Token an.

Bei ausbleibenden Bestätigungs-E-Mails darf eine vertrauenswürdige Projektadministration ein konkret zugeordnetes bestehendes Konto zusätzlich mit `manualAccessApproved: true` freigeben. Nur die Kombination aus `administrator: true` und `manualAccessApproved: true` erlaubt einem nicht anonymen Konto den Zugang ohne E-Mail-Bestätigung. Eine normale Registrierung, eine bloße Administratorrolle bei unbestätigter Adresse oder ein einzelnes Freigabe-Claim genügen nicht. Der Firebase-Status `emailVerified` wird dabei ausdrücklich nicht verändert: Die manuelle Kontofreigabe bestätigt nicht den Besitz des Postfachs. Vor Freigabe muss die zuständige Person das Konto außerhalb des fehlgeschlagenen E-Mail-Verfahrens eindeutig zuordnen. Diese Ausnahme darf niemals pauschal an neue Registrierungen vergeben werden.

Die Freigabe behebt nicht die Mailzustellung. Insbesondere kann auch ein späteres Zurücksetzen des Passworts per E-Mail scheitern. Ein vergessenes Passwort muss dann über die vertrauenswürdige Projektadministration wiederhergestellt werden. Zugangsdaten dürfen niemals in Chat, Frontend oder Repository abgelegt werden.

Diese Rolle erlaubt Lesen, Anlegen und Bearbeiten aller Kurse einschließlich Klassen, Terminen und Exporten. Reguläre Kursleitungen behalten ausschließlich ihre eigenen Kurse. Klassenlinks bleiben auf ihre Klasse begrenzt. Auch Administratoren können im Browser keine Rollen verteilen, ändern oder auflisten. Zum Widerruf das Claim über denselben vertrauenswürdigen Zugang auf `false` setzen. Bereits ausgestellte ID-Tokens bleiben bis zu ihrem Ablauf (bis zu einer Stunde) gültig; eine erneute Anmeldung/Token-Erneuerung übernimmt den Widerruf. Bereits gelesene Daten können nicht rückwirkend zurückgerufen werden.

Die ursprüngliche `ownerUid` eines Kurses bleibt bei gemeinsamer Bearbeitung unverändert. Bestehende Daten benötigen dafür keine Umschreibung. Gleichzeitige Änderungen mehrerer Administratoren und Klassen verwenden dieselben Transaktionen wie bisher. Die Administratorrolle benötigt weder Cloud Functions noch einen kostenpflichtigen Tarif.

## Berechtigungen und Datenmodell

- Firebase Auth: ausschließlich serverseitig vergebene gemeinsame Rolle `administrator: true`, zusätzlich bestätigte E-Mail oder ausdrückliche manuelle Kontofreigabe erforderlich.
- `courses/{id}`: unveränderliche Kursleitung, Titel, Version, Terminliste.
- `courses/{id}/private/config`: Schüler, Klassen, geheime Tokens; nur die Kursleitung und freigeschaltete Administratoren.
- `courses/{id}/sessions/{date}`: vollständige historische Teilnehmerliste pro Termin; nur die Kursleitung und freigeschaltete Administratoren.
- `channels/{SHA256(token)}`: begrenzte Klassenansicht ohne andere Klassen oder geheime Tokens.
- `channels/{hash}/lessons/{date}`: Teilnehmer und Meldung genau dieser Klasse an diesem Termin.

Ein Klassenlink ist ein **geheimer Zugangsschlüssel**, keine persönliche Identitätsprüfung. Wer ihn besitzt, darf die betreffende Klasse lesen und melden. Im Hintergrund erfolgt eine anonyme Firebase-Anmeldung; es gibt kein zusätzliches Passwortformular. Die unvorhersehbaren Kanaladressen dürfen nicht aufgelistet werden. Tokens stehen weiterhin ausschließlich im URL-Fragment und werden nicht als Seitenadresse an GitHub Pages übertragen.

Klassen dürfen nur vollständige Meldungen für die eigenen Teilnehmer mit gültigen Statuswerten und Serverzeitstempel ersetzen. Sie dürfen keine Namen, Zuteilungen, Berechtigungen oder Ausfälle verändern. Ausgefallene Termine und veraltete Teilnehmerlisten werden geprüft. Beim Erneuern eines Links werden der alte Kanal und seine Termindokumente atomar entfernt. Ein bereits geöffnetes Klassenfenster erhält dann einen Zugriffsfehler.

Die Kursleitung führt Meldungen und historische Teilnehmerlisten für Anzeige/Export zusammen. Transaktionen schützen gleichzeitige Meldungen vor Überschreiben. Das Firebase SDK verwendet hier nur den Speichercache, keine dauerhafte Firestore-Datenablage im Browser.

Die Security Rules sind ein getesteter Prototyp. Vor breiter Verteilung der Links sind insbesondere die Regeln und die reale Firebase-Konfiguration noch einmal zu prüfen. Die Prüfung ersetzt keine Zusage vollständiger Fehlerfreiheit.

## Lokal und Tests

Node 24 und Java 21 für den Firestore-Emulator verwenden:

```sh
npm ci
# Die öffentliche Projektkonfiguration ist bereits eingerichtet.
# .env ist nur für ein anderes Zielprojekt erforderlich (alle vier Werte setzen).
npm run dev
npm test
npm run test:rules
npm run build
npx tsc --noEmit -p tsconfig.firebase.json
```

Die Regeltests verwenden ausschließlich das lokale Demo-Projekt `demo-kursblick`. Sie prüfen Kursgrenzen, verbotene Listenabfragen, Rollenerhöhung, Pflichtfelder, Statuswerte, vollständige Meldungen, gleichzeitige Änderungen, zukünftige Teilnehmer, Löschungen, Ausfälle und den sofortigen Widerruf alter Links.

GitHub Actions führt Modelltests, Regeltests und Build auch für Pull Requests aus. Pull Requests veröffentlichen keine Pages-Version. Ein produktiver Build wird bei fehlender oder unvollständiger Firebase-Webkonfiguration abgebrochen.

## Abgeschlossene Datenübernahme

Der vorhandene Kurs wurde vollständig nach Firebase übernommen und dort geprüft. Die Anwendung benötigt weder eine Supabase-Verbindung noch Zugangsdaten des früheren Backends. Das einmalige Importwerkzeug und die alten Supabase-Dateien wurden nach der erfolgreichen Umschaltung entfernt. Frühere Quellstände bleiben über die Git-Versionsgeschichte nachvollziehbar.

Die Firebase-Klassenlinks unterscheiden sich von den früheren Links. Nur Links aus der aktuellen App verwenden. Das Entfernen der Repository-Dateien löscht kein externes Supabase-Projekt und keine dort gespeicherten Daten.


## Listen, Links und Rollen

Die Navigation heißt **Tabelle** und **Links**. Tabellenlegende und zusätzliche Fußtexte entfallen. Klassenkopfzeilen erstrecken sich über die komplette Tabellenbreite und halten ihre linksbündige Beschriftung am sichtbaren linken Rand. Nicht gemeldete Statuszellen enthalten keinen Text.

Unter **Links** wird bei einer Klasse nur noch der Name bearbeitet. Die frühere Zuordnung von **L1** und **L2** zu Klassen entfällt: Bestehende Zuordnungen (`groups[].lehrer`) werden bei der nächsten Verwaltungsänderung entfernt, die Lehrer selbst bleiben in der zentralen Lehrerliste. Gleiche normalisierte Lehrernamen sind in der Lehrerliste nicht erlaubt. Alte Verantwortlicher-/Helferzuordnungen werden ebenfalls entfernt; Schüler und historische Anwesenheitsdaten bleiben erhalten. Lehrer werden nicht automatisch aus alten Schülerrollen übernommen.


Die Klassenansicht enthält weder Seitenleiste noch globale Kopfzeile oder die Überschrift „Anwesenheit melden“. Auch während des Ladens wird bei einem Klassenlink keine Administration eingeblendet. Die serverseitige Begrenzung auf die eigene Klassenmeldung bleibt bestehen.


## Terminwahl in der Klassenansicht

Die Auswahl zeigt den aktuellen Termin (den zuletzt begonnenen, einschließlich heute), die drei Termine davor und die drei kommenden Termine. Standardmäßig bleibt der zuletzt begonnene Termin gewählt, auch am Folgetag. Erst mit Beginn des Termintags in **Europe/Berlin** wird dieser Termin zur automatischen Vorauswahl. Ohne vergangenen/heutigen Termin bleibt die Auswahl zunächst leer; ein zukünftiger Termin kann ausdrücklich gewählt werden. Die Verwaltung behält ihre bisherige Terminwahl.

Eine bewusst gewählte Auswahl und ungesendete Angaben werden bei Aktualisierungen nicht überschrieben, solange der Termin im verfügbaren Zeitfenster bleibt. Wird ein Termin gelöscht oder fällt er aus diesem Fenster, wird ein alter Entwurf verworfen und ein Hinweis angezeigt. Das Kalenderdatum wird bei Fokuswechsel und regelmäßig aktualisiert, damit auch eine geöffnete Ansicht einen Tageswechsel berücksichtigt.

Die Schülernummerierung beginnt bei 01.

Lehrer werden als getrennt gekennzeichnete Terminzeilen mit klassenbezogenen Zeilen-IDs gespeichert; sie werden nicht in die Schülerstammliste aufgenommen. Vorhandene Einträge werden beim Laden der Verwaltung für die zwei meldbaren vergangenen Termine und alle zukünftigen Termine automatisch veröffentlicht. Ändert sich die Lehrerbesetzung in diesem Zeitraum, werden betroffene Klassenmeldungen geöffnet und entfernte Lehrerstatus bereinigt; Schülerstatus und ältere historische Termine bleiben erhalten. Einmaliges Öffnen der Verwaltung nach dem Update veröffentlicht bestehende L1/L2-Zuordnungen auch für bereits verteilte Klassenlinks. Das vorhandene Firestore-Regelwerk begrenzt Meldungen weiterhin auf die vorgegebenen Zeilen-IDs; ein Regel-Deployment ist nicht nötig.

Datum und „Zuletzt gesendet“ stehen in einer gemeinsamen Zeile; Klassenname, Leitungsname und zusätzliche Fußhinweise entfallen. Auf dem Handy stehen Name und zwei kompakte Statusbuttons in einer Zeile: Haken = anwesend, Kreuz = abwesend. „Entschuldigt“ kann nicht mehr gewählt werden. Frühere Einträge bleiben in gespeicherten Daten und Exporten erhalten; beim erneuten Bearbeiten einer solchen Meldung erscheint zunächst abwesend und wird erst mit Senden gespeichert. Zugängliche Beschriftungen nennen weiterhin den vollständigen Status und den Schülernamen.


## Seitenwahl und bestätigte Änderungen

Die Verwaltung merkt sich die Seite im URL-Parameter `view` (Tabelle oder Links; ältere Adressen mit der Übersicht öffnen die Tabelle). Neuladen erhält die aktuelle Seite. Persönliche Klassenlinks bleiben unverändert und enthalten weiterhin keine Verwaltungsnavigation.

Nach einer Verwaltungsänderung zeigt die Oberfläche unmittelbar den von Firestore bestätigten Transaktionsstand. Das bisherige vollständige Nachladen aller Klassen nach jedem Speichern entfällt. Unabhängige Lesezugriffe beim Laden laufen parallel. Live-Änderungen werden erst gemeinsam veröffentlicht, sobald die betroffenen Listener synchron sind; ältere Kursversionen überschreiben keinen neueren Stand. Fehlgeschlagene Transaktionen werden weiterhin als Fehler angezeigt.
