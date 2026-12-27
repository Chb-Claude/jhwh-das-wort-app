# JHWH Das Wort – App für iPhone und iPad

- `src/index.html`: die Web-App. Für eine neue Version diese Datei ersetzen.
- `src/app.css`: Zusätze nur für die App, z. B. das iPad-Layout.
- `npm ci && npm run sync`: baut die App-Fassung und gleicht das Xcode-Projekt ab.
- `src/notizen.js`: speichert Notizen und Markierungen in der App, mit Sicherung und Wiederherstellung.
- `src/tagesverse.txt`: Auswahl für den Vers des Tages, eine Stelle pro Zeile. Widget und Erinnerung nutzen dieselbe Liste.
- `ios/App/TagesversWidget`: das Widget.
- `design/app-icon.svg`: Vorlage des App-Icons.
- `docs`: öffentliche Hilfe-Seite und Datenschutzerklärung (GitHub Pages).
- TestFlight: unter «Actions» den Ablauf «Zu TestFlight hochladen» von Hand starten.
- Testbau: läuft bei jedem Hochladen unter «Actions», mit Bildern vom Simulator.

Bibeltext: Schlachter 1951, © 1951 Genfer Bibelgesellschaft, CC BY 4.0, Quelle eBible.org.
