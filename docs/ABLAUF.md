# Ablauf: Von der Änderung bis aufs iPad

So kommt eine Änderung sicher zu den Kindern. Claude Code hält sich an diese Reihenfolge.

## Zweige

- **`entwicklung`**: Hier wird gearbeitet und gesammelt. Jede Änderung ist ein eigener Commit.
- **`main`**: Das ist die Version, die die Kinder haben. Jeder Push auf `main` geht automatisch live (GitHub Actions → GitHub Pages).
- Hochgeladen wird nur, wenn der Elternteil „hochladen“ sagt. Dann wird `main` auf `entwicklung` vorgespult (fast-forward), nie umgekehrt.

## Vor jedem Commit

`npm run build` muss fehlerfrei durchlaufen. Der Build prüft automatisch:

1. **Inhalte** (`npm run check`): alle Module und Klassenarbeiten im richtigen Format
2. **Tests** (`npm test`, Dateien unter `tests/`):
   - jede Aufgabe in jedem Modul: Die richtige Lösung wird angenommen, eine falsche abgelehnt
   - Mathe-Generatoren: Die Lösung stimmt immer
   - Probearbeit, Klassenarbeit (Spickzettel, Countdown, Notenfrage), Lernzeit, Zahlenvergleich
   - Die Versionsnummer in `package.json` passt zu `src/lib/neuigkeiten.ts`
3. **TypeScript**: keine Typfehler

Derselbe Build läuft auch auf GitHub vor dem Veröffentlichen. Schlägt er fehl, bleibt die alte Version online.

Neue Logik bekommt einen Test unter `tests/`. Wird ein Fehler gefunden, kommt zuerst ein Test dazu, der ihn zeigt, dann die Korrektur.

## Auf dem iPad testen, bevor es live geht

1. Am Rechner läuft der Entwicklungs-Server (`npm run dev`, Claude Code startet ihn als „lernapp-dev“).
2. Das iPad ist im selben WLAN. In Safari öffnen: **http://192.168.178.110:5173**. Die Adresse zeigt der Server beim Start unter „Network“, sie kann sich ändern.
3. Dort ist es eine eigene Test-App mit eigenen Test-Daten. Der echte Lernstand der Kinder (installierte App) bleibt unberührt. Ein Testprofil anlegen, z. B. „Test“.
4. Alles Neue einmal durchspielen, hoch und quer, hell und dunkel.
5. Erst wenn es passt: „hochladen“.

Hinweis: Über WLAN läuft die Test-App ohne Offline-Modus, das ist normal (geht nur über https).

## Versionsnummer und „Was ist neu“

Vor jedem Hochladen:

1. In `src/lib/neuigkeiten.ts` oben eine neue Version eintragen: Nummer, Datum, 2–5 kurze, kindgerechte Punkte.
2. Dieselbe Nummer in `package.json` bei `"version"` eintragen (der Test prüft das).
3. Nummern: **1.2 → 1.3** bei neuen Funktionen, **1.2.0 → 1.2.1** bei kleinen Korrekturen.

Nach dem Update zeigt die App einmal die Karte „✨ Neu in der App“. Ganz unten auf der Startseite steht die Versionsnummer mit „Was ist neu?“, so sieht man auf jedem iPad, welcher Stand läuft.

## Beim Hochladen

1. Prüfen, dass nichts Privates im Git ist: keine Namen, keine Schule, keine Buchfotos, kein Stundenplan, keine E-Mail-Adresse in Commits.
2. Version und „Was ist neu“ eingetragen?
3. `main` auf `entwicklung` vorspulen und pushen.
4. Warten, bis die neue Version online ist, und kurz prüfen.
