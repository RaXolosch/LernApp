# Lern-App – Regeln für Claude

Lern-App (PWA) für ein Kind der 7. Klasse, läuft auf dem iPad. Der vollständige Plan steht in [PLAN.md](PLAN.md); bei Widersprüchen gilt PLAN.md.

## Goldene Regel

**Neue Module sind nur JSON-Dateien unter `src/content/`.** Für ein neues Thema wird kein Code geändert: eine Datei `src/content/<fach>/<thema>.json` anlegen, fertig. Die App findet sie automatisch (über `import.meta.glob`). Braucht ein Modul einen neuen Aufgabentyp, ist das eine Code-Änderung und gehört zur passenden Phase.

## Technik-Stack

- Vite + React + TypeScript
- vite-plugin-pwa (Offline, Home-Bildschirm-Icon, Vollbild)
- IndexedDB über Dexie (Profile, Fortschritt, Statistiken – nur lokal auf dem Gerät)
- Hosting: GitHub Pages, Deploy automatisch per GitHub Actions bei jedem Push auf `main`
- Vorlesen: Web Speech API · Sync ab Phase 6: Supabase (Free Tier)
- Keine weiteren Laufzeit-Abhängigkeiten ohne guten Grund. Kein Backend vor Phase 6.

## Ordnerstruktur

```
src/
  content/<fach>/<thema>.json   Module (nur Daten)
  lib/        Modul-Lader, Typen, Prüf-Logik, Datenbank (Dexie),
              Lernkartei (lernkartei.ts = reine Logik, fortschritt.ts = Stand pro Modul/Regel)
  components/ wiederverwendbare UI-Teile
  tasks/      eine Komponente pro Aufgabentyp (Komma.tsx, Auswahl.tsx, …)
  screens/    ganze Bildschirme (Profile, Start, Modul, Runde, Merkzettel)
public/       Icons, statische Dateien
.github/workflows/deploy.yml   GitHub-Pages-Deploy
```

## Modul-Format (Kurzfassung)

Pflichtfelder: `id` (eindeutig, z. B. `deutsch-kommasetzung`), `fach`, `titel`, `klasse`, `merkzettel` (Markdown), `regeln[]`, `aufgaben[]`.

- Regel: `id`, `titel`, `text`, `beispiel`, optional `merkspruch`, `anders`.
- Aufgabe: `id` (im Modul eindeutig), `typ`, `regel` (verweist auf eine Regel-`id`), `erklaerung`, plus typabhängige Felder:
  - `komma`: `satz` – Kommas an den richtigen Stellen; `(,)` = erlaubt, aber nicht nötig.
  - `auswahl`: `frage`, `optionen` (2–4), `richtig` (Index ab 0).
  - `richtigfalsch`: `aussage`, `richtig` (true/false).
  - `luecke`: `frage`, `loesungen` (alle richtigen Schreibweisen; Groß/klein egal, ein vorangestelltes Pronomen wie „wir …“ wird akzeptiert).
  - `zuordnen`: `frage`, `paare` (2–6 × ["links", "rechts"], rechte Seiten verschieden).
  - `ordnen`: `frage`, `teile` (richtige Reihenfolge), optional `alternativen` (weitere richtige Reihenfolgen, Groß/klein egal).
  - `karteikarte`: `vorne`, `hinten`, optional `sprache` (z. B. "en-GB" fürs Vorlesen); `erklaerung` hier optional.
  - `generator`: `art` (eine aus `GENERATOR_ARTEN` in `src/lib/mathe/generatoren.ts`, darunter die Grundschul-Arten für Klasse 4), optional `nenner` [min, max] für Brüche; `erklaerung` hier optional (es gibt den Rechenweg). Zu kurze Runden werden mit Generator-Aufgaben aufgefüllt, die Stufe 1–3 folgt dem Lernkartei-Fach. Neue Rechenart = Code-Änderung in `generatoren.ts`. Die Arten `tafel-…` (Subtrahieren mit Übertrag, Ergänzungsverfahren) zeigen statt des Eingabefelds die Stellenwerttafel (`src/tasks/Stellenwerttafel.tsx`, Logik und Fehlersuche `src/lib/mathe/tafel.ts`): Stufe 1 führt Spalte für Spalte (unterwegs verbessert zählt halb), ab Stufe 2 füllt das Kind sie allein aus.
- Jede Aufgabe außer `karteikarte` kann `tipps` haben: 1–2 Texte (Tipp 1 = Hinweis, Tipp 2 = halbe Lösung, je ≤ 200 Zeichen). Fehlt das Feld, erzeugt `src/lib/tipps.ts` die Tipps aus Regel und Aufgabe. Mit Tipp zählt eine Antwort halb, mit „Lösung zeigen“ gar nicht. Der erste Tipp kommt erst nach einer Wartezeit (Standard 20 s, im Eltern-Bereich: sofort/10/20/30 s, localStorage `lernapp.tippWarten`), jede weitere Stufe nach der Hälfte.
- Musik: `auswahl`, `richtigfalsch` und `luecke` können `noten` haben: `{ "schluessel": "violin"|"bass", "noten": ["c1", "fis1", "b", "G"] }` (deutsche Tonnamen, 1–10 Noten) – die App zeichnet dann ein Notensystem über die Frage (`src/components/Notenzeile.tsx`, Logik in `src/lib/noten.ts`).
- Optional am Modul: `check` (5–40): Knopf „Check: n Fragen“ auf der Modulseite, Fragen reihum aus allen Regeln, Sterne statt Note und Auswertung pro Regel (sitzt ab 80 %, wackelt ab 50 %, sonst üben); gespeichert als Probearbeit mit Ziel `check:<modulId>`.
- Beispiel im Detail: PLAN.md → „Modul-Format“.

**Klassenarbeiten** trägt jedes Kind selbst im **Kalender** ein (pro Profil in Dexie, Tabelle `arbeiten`; Themen = angehakte Modul-Regeln). Die älteren Dateien `material/klassenarbeiten/<name>.json` sieht nur noch ein Profil, dem sie zugeordnet sind (Tabelle `noten`, einmalig über `ordneDateiArbeitenZu()` in db.ts) – keine neuen mehr anlegen. Format der Dateien (nur diese JSON-Dateien kommen ins Git, die `.md`-Übungstests dort nicht): `id`, `fach`, `titel`, `datum` (JJJJ-MM-TT), `module` (Modul-ids), `themen[]` mit `titel`, `regel`, `beispiel`, `falle` (je höchstens 120 Zeichen) und `regeln` (Regel-ids aus diesen Modulen, für die Fehler-Statistik). Daraus entsteht der Spickzettel, siehe PLAN.md. `alleArbeiten()` in `src/lib/content.ts` führt beide Quellen zusammen.

**Profile** haben Spitzname, Avatar, Klasse, Schulform und Bundesland (`src/lib/profil.ts`). Jedes Profil sieht nur Module mit seiner `klasse` (`sichtbareModule()` in content.ts). Im Formular kommt die Schulform zuerst, die Klassen passen dazu (`klassenFuer()`); Bundesland filtert noch nichts.

**Grundschule** (`istGrundschule()` in profil.ts: Schulform „Grundschule“ oder Klasse ≤ 4) schaltet automatisch den Grundschul-Modus: Runden mit 6 Aufgaben (`RUNDEN_LAENGE_GRUNDSCHULE`), Klasse `gs` am `<html>` (größere Aufgabenschrift), Vorlese-Taste bei jeder Aufgabe, keine Probearbeit und keine Probearbeits-Abzeichen (`NICHT_IN_GRUNDSCHULE`). Statt Probearbeit gibt es den **Wochen-Check** (`src/lib/wochencheck.ts`, `src/screens/WochenCheck.tsx`): 8 Aufgaben aus den Modulen der letzten 7 Tage, 1–3 Sterne statt Note, gespeichert als Probearbeit mit Ziel `woche:<JJJJ-Www>`. **Schulbücher** stehen als reines Inhaltsverzeichnis (Kapitel, Themen, Seiten pro Kürzel wie MB/AH/F&F, verknüpfte Modul-ids – kein Bearbeitungsstand, keine Buchinhalte) in `src/buecher/*.json`; Eltern tragen im Eltern-Bereich die Seiten aus dem Wochenplan ein (Profilfeld `wochenplan`, nur auf dem Gerät), `src/lib/buecher.ts` ordnet sie den Themen zu, die Startseite zeigt 7 Tage lang „Diese Woche in der Schule“. Neues Klasse-4-Modul → passende Themen in der Buch-JSON verknüpfen. Große Zahlen dürfen mit Leerzeichen eingegeben werden (537 000).

**Belohnung** – Logik in `src/lib/belohnung.ts` (Tagesziel, Serie) und `src/lib/abzeichen.ts` (46 Abzeichen, reine Logik mit Tests), Laden in `useBelohnung.ts`: Tagesziel = Minuten aktiver Lernzeit (pro Profil `tageszielVerlauf`, nur im Eltern-Bereich änderbar, ein neues Ziel gilt erst ab dem Tag der Änderung), Serie mit einem freien Tag pro Woche; Wochenenden, Feiertage und Ferien (`src/lib/ferien.ts`, Tabellen pro Bundesland – jedes Schuljahr ergänzen) unterbrechen nicht. Fertige Runden landen in Dexie (Tabelle `runden`). Abzeichen nur für Können und Dranbleiben; erreichte bleiben (localStorage `lernapp.abzeichen.<profilId>`, ist in der Sicherung; alte Abzeichen werden übernommen). Vitrine `src/screens/Abzeichen.tsx`, Freischalt-Animation `src/components/Freischalten.tsx`, Klänge abschaltbar (Standard aus). Keine Münzen, kein Shop. Einzige echte Belohnung ist das YouTube-Ticket (Entscheidung der Eltern vom 24.12.2026).

**YouTube-Ticket** (`src/lib/ticket.ts` = reine Logik, `src/lib/useTicket.ts` = Laden, `src/components/TicketKarte.tsx`, `src/components/TicketEltern.tsx`, `src/screens/TicketSeite.tsx`): pro Profil im Feld `ticket` (Standard aus), einstellbar im Eltern-Bereich: Minuten pro Ticket (20), Tickets pro Tag (1), Wochentage. Lernzeit nach dem Tagesziel zählt, aber nur aus Runden mit mindestens 60 % richtig. Verdiente Tickets liegen in Dexie (Tabelle `tickets`), gelten nur am selben Tag und werden von Eltern von Hand eingelöst; die App steuert YouTube nicht.

**„Tagesziel geschafft“** (`src/screens/TageszielGeschafft.tsx`, Logik `src/lib/tagesziel.ts`, Laden `src/lib/useTagesziel.ts`): einmal pro Tag nach der Runde (oder Probearbeit), mit der das Tagesziel erreicht ist; zeigt Lernzeit, Trefferquote, Serie und bis zu 3 Vorschläge nach fester Reihenfolge (Fehler → Arbeit/Wochen-Check → fällige Karten → Abzeichen → Schulthema → schwächstes Thema). Gemerkt in localStorage `lernapp.tageszielGezeigt.<profilId>`.

**Eigene Module / Fotofunktion** (`src/screens/Lernzettel.tsx`, Prüfung in `src/lib/importmodul.ts`): Fotos werden nur im Speicher verkleinert und über das Teilen-Menü weitergegeben, nie gespeichert. Aus den Fotos baut Claude Code eine Modul-Datei (normales Modul-Format); das Kind liest sie ein, sie landet pro Profil in Dexie (Tabelle `eigeneModule`, id mit Vorsilbe `eigen-`, Klasse = Profilklasse) und nie im Git. Fehlerhafte Aufgaben werden beim Einlesen weggelassen. Löschen fragt die Eltern-PIN ab.

**Kurse** (Wissen außerhalb der Schule, z. B. USA: erst entdecken, dann abfragen): `src/kurse/<fach>.json` = Kapitelliste, ein Kapitel = ein Modul mit `kapitel` (Nummer; Titel wie in der Kapitelliste), eine Lektion = eine Regel mit `karten` (2–7 × `titel`, `text` ≤ 320 Zeichen, optional `merke`, `bild` aus `src/lib/kursbilder.ts`, gezeichnet in `src/components/KursBild.tsx`). Aufgaben haben `karte` (Index ab 0): Bei einem Fehler in der Lektion wird diese Karte noch einmal gezeigt. Die ersten 5 Aufgaben einer Regel kommen direkt nach den Karten (leichteste zuerst, jede Karte mindestens einmal, kein `luecke`). Aufgaben eines Kurses sind überall gesperrt, bis ihre Lektion geschafft ist (`sichtbar()` in ausgeblendet.ts, Logik `src/lib/lektionen.ts`, Dexie-Tabelle `lektionen`). Alle Lektionen geschafft = Stempel im Reisepass (`src/screens/Reisepass.tsx`, `Lektion.tsx`), danach Kapitel-Quiz (`check`). Kapitel ohne Modul (oder Module ohne `karten`) erscheinen als „kommt bald“. Ein Kapitel mit `klasse` in der Kapitelliste sieht nur diese Klasse (Bonus „Alle 50 Staaten“, `kapitelFuer()`). Karten-Bilder der USA (`karte…`, `regionen`, `region-…`) können `orte` haben: [Name, Länge, Breite] wird als Stern eingezeichnet. **Staaten-Karte** (`src/screens/StaatenKarte.tsx`, Daten `src/lib/staaten.ts`): Kachelkarte zum Antippen, jeder Staat gleich groß (Lage ungefähr, Nachbarn echt), Lernzeit zählt wie Allgemeinwissen. Fehler in der ersten Lektion zählen nicht, Lernzeit zählt normal für Tagesziel und Ticket.

**Allgemeinwissen** (`src/lib/wissen.ts` = Logik, `src/lib/useWissen.ts` = Laden, `src/components/WissenKarte.tsx`, `src/screens/WissensLeiter.tsx`): Spiel statt Kurs. Fragen in `src/wissen/grundschule.json` und `sekundarstufe.json` (`id`, `kat`, `schwer` 1–3, `frage`, 4 `optionen` mit der richtigen zuerst, `fakt` ≤ 220, `tipp` ≤ 120 Zeichen; ids nie ändern, pro Kategorie und Schwierigkeit mindestens 5). **Frage des Tages** auf der Startseite: zählt nicht für die Serie und nicht als Lernzeit. **Wissens-Leiter**: 15 Sprossen, 3 Leben, 3 Joker; zählt höchstens 5 Minuten am Tag als Lernzeit (`WISSEN_LERNZEIT_MS`, modulId `wissen`). Falsche oder nur mit Joker gelöste Fragen kommen an einem anderen Tag zuerst wieder. Dexie-Tabellen `wissen`, `tagesfragen`, `leitern`. **Schätz-Profi** (`src/screens/SchaetzSpiel.tsx`, Logik `src/lib/schaetzen.ts`, Fragen `src/wissen/schaetzen.json`: `id`, `stufe` 1 = alle / 2 = nur Sekundarstufe, `frage`, `antwort` > 0, `einheit`, `fakt`; keine Jahreszahlen, weil die Punkte nach dem prozentualen Abstand gehen): 5 Zahlen, je 0–100 Punkte, zählt in dieselben 5 Minuten. **Duell** (`src/screens/Duell.tsx`): zwei auf einem Gerät (anderes Profil oder „Gast“), je 5 Fragen auf der eigenen Stufe, dann eine gemeinsame Schätzfrage für 2 Punkte; zählt nicht als Lernzeit, für das Abzeichen höchstens 2 Siege pro Tag. Dexie-Tabellen `duelle`, `schaetzspiele`.

**Stundenplan** (`src/lib/stundenplan.ts`, Seite `src/screens/Stundenplan.tsx`): pro Profil im Feld `stundenplan` (5 Listen Mo–Fr, nur Fachnamen, keine Zeiten/Räume/Lehrkräfte). Die Startseite zeigt den nächsten Schultag mit einem Übungsvorschlag pro Fach. Den echten Stundenplan nie ins Git.

**Abend-Check** (`src/lib/abendcheck.ts`, Karte `src/components/AbendCheck.tsx`): ab 16 Uhr vor jedem Schultag laut Stundenplan eine Liste zum Abhaken (allgemeine Punkte, Sachen pro Fach aus `profil.packliste` oder Vorschlag, „für die Arbeit gelernt“). Pro Profil und Abend in Dexie (Tabelle `abendChecks`, wird beim ersten Erscheinen angelegt). Eigene Serie mit einem freien Abend pro Woche, Abzeichen `abend-5`/`abend-20`, Übersicht im Eltern-Bereich.

**Eltern-Bereich** (`src/screens/Eltern.tsx`, Knopf „🔒 Eltern“ auf der Startseite): 4-stellige PIN pro Gerät, nur als Hash (`src/lib/elternpin.ts`, localStorage `lernapp.elternSchutz`), Ersatz-Code beim Anlegen, 60 s Sperre nach 5 Fehlversuchen, nach 5 Minuten ohne Eingabe wird wieder nach der PIN gefragt (`ELTERN_PAUSE_MS`). Übersicht pro Kind (`src/lib/elternstatistik.ts`), Fokus-Timer (pro Profil im Feld `fokusMinuten`, 15–60 Minuten, Standard 25, 0 = aus; `src/lib/fokus.ts`) und „Modul zurücksetzen“ – das gibt es nur noch hier, nicht mehr auf der Modulseite. Profil löschen fragt ebenfalls die PIN ab (`PinAbfrage` in `src/components/PinFeld.tsx`), sofern eine festgelegt ist.

## Phasen

1. Gerüst, PWA, Profile, Modul-Lader, Typen `komma`/`auswahl`/`richtigfalsch`, Merkzettel, Hosting
2. Lernkartei (5 Fächer), Fortschritt pro Regel, restliche Typen, Vorlesen, Merksprüche, „Erklär's mir anders“, Fehlerheft, Fokus-Timer, Mathe-Generator
3. Klassenarbeits-Modus, Countdown, Spickzettel, Probearbeit mit Note
4. XP, Level, Tages-Serie, Abzeichen, Belohnungen
5. Eltern-Bereich mit PIN, Statistiken, Backup
6. Supabase-Sync, Eltern-Übersicht auf dem Handy

Phase für Phase arbeiten. Nach jeder Phase kurz zusammenfassen und fragen, ob es weitergeht.

## Weitere Regeln

- UI-Texte auf Deutsch, kindgerecht, kurz. Lösungen erst nach der Antwort zeigen.
- Tippflächen mindestens 44 px (besser 48), große Schrift, iPad hoch und quer, Hell-/Dunkelmodus.
- **Design C „Neon-HUD“** (Vorlagen in `docs/design/`, nur lokal, nicht im Git; Quelle ist `docs/design/design.css` und `docs/design/README.md`): alle Farben, Schriften, Abstände als Variablen in `src/styles/tokens.css` – keine eigenen Hex-Werte in Seiten. Grundbausteine in `src/styles/hud.css`: Karten, Knöpfe, Tags und Eingaben mit Schnittecken oben links / unten rechts, Rand als Innenschatten (`--bc`) statt `border`. Knöpfe immer über `src/components/Knopf.tsx` (`k="pri"` nur für den einen Hauptknopf, sonst `sel`, `okb`, `badb`, `sm`, `xs`, `nc`, `iconly`, `wide`, `tile`). Sechsecke nur als Schmuck, nie als Knopf. Dunkel ist Standard, Hell über die Klasse `light` am `<html>` (Wahl pro Profil, `src/lib/thema.ts` + Skript in `index.html`); Startbildschirm und Freischalt-Animation bleiben dunkel. Icons: `src/components/Icon.tsx` (Lucide-Stil), keine Emojis in neuen Oberflächen.
- Feedback-Farben: grün = richtig, rot = falsch gesetzt, orange = hat gefehlt.
- Jedes Fach hat Farbe + Symbol in `src/lib/faecher.ts` (unbekannte Fächer bekommen automatisch eine Ersatzfarbe). Bildschirme eines Moduls tragen `className="fach-thema"` + `style={fachVars(fach)}`, dann färbt `--akzent` alles passend.
- Animationen kurz halten (Kurve `--kurve`) und `prefers-reduced-motion` respektieren. Schriften: Oxanium (Titel, Zahlen, Knöpfe) und Inter (Text), lokal über `@fontsource` in `main.tsx`.
- Keine echten Namen oder persönlichen Daten speichern (nur Spitzname + Avatar; dazu grob Klasse, Schulform, Bundesland – keine Schule, kein Ort).
- Vite `base` muss zum GitHub-Pages-Pfad passen (`/<repo-name>/`).
- Vor jedem Commit: `npm run build` muss ohne Fehler durchlaufen (prüft alle Modul-JSONs und führt die Tests unter `tests/` aus). Neue Logik bekommt einen Test.
- Ablauf von der Änderung bis aufs iPad (Zweige `entwicklung` → `main`, Test auf dem iPad über WLAN, Versionsnummer und „Was ist neu“ in `src/lib/neuigkeiten.ts`): siehe [docs/ABLAUF.md](docs/ABLAUF.md).
