#!/bin/bash
# Prüft auf iPhone und iPad: Notiz schreiben, Browserspeicher löschen, neu starten, Notiz noch da?
set -euo pipefail
ID=ch.bornchristian.jhwhdaswort
APP=build/Build/Products/Debug-iphonesimulator/App.app
mkdir -p bilder
cp "$APP/public/index.html" original.html
fehler=0
for art in iPhone iPad; do
  id=$(xcrun simctl list devices available | grep "^ *$art" | head -1 | grep -oE '[0-9A-F-]{36}')
  xcrun simctl boot "$id"; xcrun simctl bootstatus "$id" >/dev/null
  cp test/selbsttest.js "$APP/public/"
  sed 's#<script src="app.js"></script>#<script src="app.js"></script><script src="selbsttest.js"></script>#' original.html > "$APP/public/index.html"
  xcrun simctl install "$id" "$APP"; xcrun simctl launch "$id" $ID
  daten=$(xcrun simctl get_app_container "$id" $ID data)
  for i in $(seq 1 30); do sleep 5; [ -s "$daten/Library/notizen-kopie.json" ] && break; done
  echo "$art Datei:"; cat "$daten/Library/notizen.json" || true; echo
  xcrun simctl terminate "$id" $ID; sleep 2
  # Original wieder einspielen und Browserspeicher löschen
  rm "$APP/public/selbsttest.js"; cp original.html "$APP/public/index.html"
  xcrun simctl install "$id" "$APP"
  daten=$(xcrun simctl get_app_container "$id" $ID data)
  rm -rf "$daten/Library/WebKit"
  xcrun simctl launch "$id" $ID; sleep 40
  xcrun simctl io "$id" screenshot "bilder/$art.png"
  if grep -q Selbsttest "$daten/Library/notizen.json" && grep -q Selbsttest "$daten/Library/notizen-kopie.json"; then echo "$art: OK"; else echo "$art: FEHLER"; fehler=1; fi
  if xcrun simctl spawn "$id" pluginkit -m -p com.apple.widgetkit-extension 2>/dev/null | grep -q jhwhdaswort; then echo "$art Widget: angemeldet"; else echo "$art Widget: nicht gefunden"; fi
  xcrun simctl openurl "$id" jhwhdaswort://vers/43-3-16 || true; sleep 12
  xcrun simctl io "$id" screenshot "bilder/$art-Link.png"
  xcrun simctl shutdown "$id"
done
exit $fehler
