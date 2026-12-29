# KMU-Toolbox Final

Finale Fassung der KMU-Toolbox (Projektmodul III, BHT Berlin × Netzwerk Großbeerenstraße).

- `index.html`: Startseite. Werkzeugkasten: beim Öffnen springen alle Werkzeuge heraus (digitale mit Bild, analoge und „Meeting planen“ als Etiketten). Oben rechts „Filter“ (klappt das Filterfeld aus, nicht passende Werkzeuge werden blass) und „Über das Projekt“. Klick auf ein Werkzeug öffnet ein Pop-up mit Erklärung und Steckbrief.
- `agenda.html` (vorher rumschicken, Version 2), `agenda-vorort.html` (direkt vor Ort, Version 1 mit Fragen statt Begriffen), `begriffe.html` (Version 2, Themenbereiche benennbar), `ampel.html` (Stimmungsampel): digitale Werkzeuge.
- `booster.html` (Beteiligungsbooster) zeigt den Stand am Beamer. Die Moderation scannt den QR-Code vor der Sitzung oder gibt den Code auf derselben Seite ein. Die Kopplung läuft über einen öffentlichen MQTT-Dienst, ohne eigenes Backend. Nur eine Person steuert. Der Beamer behält den Stand im aktuellen Tab bis zum Beenden. Bei gesperrtem Netzwerk geht „Hier zählen“ auch ohne Handy. Mit `?local=1` lassen sich beide Ansichten in zwei Tabs desselben Browsers testen. Fakten und Belohnungen stehen in `lib/booster-facts.js`.
- `meeting.html`: Meeting planen. Schritte: Meeting (Personen, Setting, Stimmungsampel), Agenda (steht, vorab, vor Ort), Zeiten, Werkzeuge pro Punkt, Links. `?view=material` zeigt die Materialseite, `?view=tag` die Beamer-Ansicht (die Planung steckt im Link nach dem #). `ampel.html?embed=1` ist die eingebettete Ampel.
- `projekt.html`: Über das Projekt, bindet https://zweifuss950.github.io/bht-transformation/ ein.
- `lib/tools.js`: alle Werkzeug-Daten (Texte, Steckbriefe, Filterwerte). Hier neue Werkzeuge ergänzen.
- `pdf/`: PDFs der analogen Werkzeuge (Steckbriefe, bei Win-Win Pawlins Vorlage). `pdf.html?f=pdf/…&t=Titel` zeigt ein PDF mit Knopf Herunterladen. Steckbriefe neu erzeugen mit `node scripts/make-pdfs.js` (braucht Playwright).
- `img/`, `lib/`: Bilder und Bibliotheken.
