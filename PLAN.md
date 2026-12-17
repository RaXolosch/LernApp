# Lern-App – Projektplan

Stand: 2026-12-15 · Quelle: Claude-Dokument „Lern-App – Projektplan“, Tab „Plan“

**Offene Aufgaben und Reihenfolge:** siehe `docs/TODO.md` (Quelle: Claude-Dokument „Lern-App – To-do“). Vor jeder Sitzung lesen und dort die Reihenfolge einhalten.

Eine Lern-App für das iPad (7. Klasse), die als Web-App läuft, aufs Home-Bildschirm kommt und Stück für Stück um neue Module erweitert wird. Gebaut wird sie am PC mit Claude Code, in 6 Phasen. Nach Phase 1 ist sie schon benutzbar.

## Technik

| Bereich | Entscheidung | Warum |
|---|---|---|
| App-Art | Web-App (PWA), kein App Store | läuft auf jedem iPad, auch auf verwalteten Schul-iPads, ohne Mac und ohne Apple-Konto |
| Gerüst | Vite + React + TypeScript | Standard, Claude Code kennt es gut, leicht erweiterbar |
| Offline + Home-Bildschirm | vite-plugin-pwa | Vollbild-Icon wie eine App, funktioniert ohne Internet |
| Speicher auf dem iPad | IndexedDB über Dexie | Fortschritt und Statistiken bleiben auch nach Neustart erhalten |
| Hosting | GitHub Pages, automatisch über GitHub Actions | kostenlos, fester Link, jedes Update ist sofort auf dem iPad |
| Sync (Phase 6) | Supabase, kostenloser Tarif | Statistiken auch auf dem Handy der Eltern |
| Vorlesen | Web Speech API des Browsers | geht auf dem iPad ohne Zusatzkosten, gut für Englisch |

**Statistiken:** Zuerst nur auf dem iPad gespeichert, mit Backup-Export. In Phase 6 kommt die Synchronisierung, damit der Eltern-Bereich auch auf dem Handy läuft.

## Modul-Format

Jedes Thema ist eine eigene JSON-Datei unter `src/content/<fach>/<thema>.json`. Eine neue Datei reicht, und das Modul erscheint automatisch in der App. Module schreibt Claude im Chat aus einem Foto vom Lernplan.

```json
{
  "id": "deutsch-kommasetzung",
  "fach": "Deutsch",
  "titel": "Kommasetzung",
  "klasse": 7,
  "merkzettel": "## Nebensatz\nZwischen Hauptsatz und Nebensatz steht immer ein Komma …",
  "regeln": [
    { "id": "nebensatz", "titel": "Nebensatz abtrennen", "text": "Zwischen Hauptsatz und Nebensatz steht immer ein Komma.", "beispiel": "Wenn es regnet, spielen wir drinnen.", "merkspruch": "Verb, Verb – Komma!", "anders": "Zweite, einfachere Erklärung mit neuem Beispiel" }
  ],
  "aufgaben": [
    { "id": "k1", "typ": "komma", "regel": "nebensatz", "satz": "Ich bleibe zu Hause, weil ich krank bin.", "erklaerung": "Vor weil kommt ein Komma." },
    { "id": "k2", "typ": "auswahl", "regel": "nebensatz", "frage": "Welcher Satz ist richtig?", "optionen": ["…", "…", "…"], "richtig": 1, "erklaerung": "…" }
  ]
}
```

## Aufgabentypen

| Typ | So funktioniert es | Beispiel |
|---|---|---|
| `komma` | auf das Wort tippen, hinter das ein Komma gehört; `(,)` = erlaubt, aber nicht nötig | Kommasetzung |
| `auswahl` | eine richtige Antwort von 2–4 antippen | Welche Zeitform ist das? |
| `richtigfalsch` | Aussage als richtig oder falsch markieren | Regelwissen |
| `luecke` | Wort in eine Lücke tippen, mehrere richtige Schreibweisen möglich | Partizip II von „singen“ |
| `zuordnen` | Paare verbinden | Fachbegriff ↔ Erklärung |
| `ordnen` | Teile in die richtige Reihenfolge ziehen | Satzglieder, Zeitstrahl |
| `karteikarte` | Vorderseite, umdrehen, selbst bewerten | Vokabeln |

Jede Aufgabe hat eine kurze Erklärung, die nach dem Antworten erscheint. Lösungen sieht er erst, nachdem er geantwortet hat.

**Tipps:** In Übungsrunden (nicht in der Probearbeit) gibt es bei jeder Aufgabe außer Karteikarten einen Tipp-Knopf: Tipp 1 (Regel-Hinweis), Tipp 2 (halbe Lösung bzw. erster Rechenschritt), dann „Lösung zeigen“. Optional im Modul: `"tipps": ["Hinweis", "halbe Lösung"]`; sonst erzeugt die App die Tipps. Der erste Tipp kommt erst nach einer Wartezeit (Standard 20 s, im Eltern-Bereich einstellbar), jede weitere Stufe nach der Hälfte davon. Mit Tipp zählt die Aufgabe halb und rückt in der Lernkartei nicht vor, mit gezeigter Lösung zählt sie als nicht gewusst.

## Lernlogik

- **Kurze Runden:** 10 Aufgaben oder rund 10 Minuten.
- **Fehler kommen wieder** über 5 Fächer (Lernkartei-Prinzip): richtig heißt ein Fach weiter, falsch zurück in Fach 1. Wiederholung nach 0, 1, 3, 7 und 14 Tagen.
- **Fortschritt pro Regel:** „üben“ (Fach 1–2), „fast“ (Fach 3–4), „sitzt“ (Fach 5).
- **Merkzettel** in jedem Modul jederzeit aufrufbar, mit Vorlese-Knopf.
- **Merksprüche:** Jede Regel hat einen kurzen Merkspruch, z. B. „Verb, Verb – Komma!“. Er erscheint bei der Regel und nach einem Fehler.
- **„Erklär's mir anders“:** Knopf nach einem Fehler. Er zeigt eine zweite, einfachere Erklärung mit neuem Beispiel.
- **Fehlerheft:** Alle Fehler gesammelt nach Fach und Regel, jeweils mit richtiger Lösung. Daraus kann er eine Runde nur mit seinen Fehlern starten oder ein Übungsblatt drucken. Was dreimal hintereinander richtig war, fliegt raus.
- **Fokus-Timer:** 10 Minuten lernen, dann 2 Minuten Pause mit Hinweis. Die Dauer ist im Eltern-Bereich einstellbar.

## Mathe-Generator

Neben Modulen mit festen Fragen gibt es Generator-Module: Die App erzeugt die Aufgaben selbst mit Zufallszahlen, sie gehen also nie aus.

- Ein Generator-Modul beschreibt nur Art und Zahlenbereich, z. B. `{ "typ": "generator", "art": "brueche-addieren", "nenner": [2, 12] }`.
- **Erste Generatoren (7. Klasse):** Bruchrechnen (+ − · :), Dezimalzahlen, negative Zahlen, Prozentrechnung, Dreisatz, einfache Gleichungen, Terme vereinfachen.
- Die Antwort wird eingetippt. Gleichwertige Lösungen zählen auch, z. B. 2/4 = 1/2 oder 0,5.
- Nach jeder Aufgabe gibt es den **Rechenweg** Schritt für Schritt.
- Die Schwierigkeit passt sich an: Läuft es gut, werden die Zahlen größer, bei Fehlern wieder leichter.
- Fehler landen wie alle anderen im Fehlerheft.
- **Umgesetzt (Phase 2):** Brüche (+ − · :), negative Zahlen (+ − · :), Prozentwert, Grundwert, Prozentsatz, Gleichungen. Die Stufe (★ bis ★★★) folgt dem Lernkartei-Fach der Aufgabe. Dezimalzahlen, Dreisatz und Terme kommen später dazu.

## Klassenarbeits-Modus und Probearbeit

- Im Eltern-Bereich kommt eine Arbeit mit Datum, Fach und Modulen bzw. Regeln dazu.
- **Countdown** (umgesetzt): 14 Tage vor der Arbeit erscheint auf dem Startbildschirm eine Karte mit „noch 5 Tage“ (bzw. „Morgen!“/„Heute!“), Datum, „Heute dran: …“ und den Knöpfen Tagesplan und Probearbeit.
- **Tagesplan** (umgesetzt, `src/lib/tagesplan.ts`): jeden Tag eine Runde mit 10 Aufgaben aus den Themen der Arbeit.
  - 6 Aufgaben aus den 2 dringendsten Themen (jedes bekommt seinen Anteil), 4 zur Wiederholung aus den übrigen. Innerhalb gilt die Lernkartei (fällige zuerst, dann neue).
  - Dringlichkeit eines Themas = Anteil der geübten Aufgaben im Fehlerheft + (1 − Sicherheit)/2 + Tage seit dem letzten Üben (max. 4)/8. So kommen schwache Themen fast täglich, die anderen wechseln sich ab.
  - Nach der Runde steht „✓ Tagesplan für heute geschafft“ (gemerkt pro Gerät, Profil und Arbeit); weitere Runden sind möglich. Ab 3 Tagen vorher wird dann die Probearbeit hervorgehoben.
  - Die Arbeit kommt weiter als JSON-Datei; Anlegen im Eltern-Bereich folgt in Phase 5.
- **Probearbeit** (umgesetzt): jederzeit auf jeder Modulseite und beim Spickzettel einer Klassenarbeit („Generalprobe“).
  - 15 Aufgaben, reihum aus allen Themen (Regeln des Moduls bzw. Themen der Klassenarbeit), Rechenaufgaben auf mittlerer Stufe. Karteikarten kommen nicht vor (Selbstbewertung).
  - Wie eine echte Arbeit: keine Tipps, kein Merkzettel, nach jeder Antwort sofort weiter; ob es richtig war, gibt es erst am Ende.
  - Ergebnis: Note, Prozent, Zeit, „Das wackelt noch“ pro Thema (unter 75 %), alle falschen Aufgaben mit Lösung. Fehler landen im Fehlerheft.
  - Notenschlüssel (gerundete Prozent): 1 ab 92, 2 ab 81, 3 ab 67, 4 ab 50, 5 ab 30, sonst 6. Die letzte Note wird gespeichert und auf Modulseite/Spickzettel angezeigt.
  - Noch offen: Zeitlimit und eigener Notenschlüssel der Lehrkraft (einstellbar im Eltern-Bereich, Phase 5).

### Spickzettel

- Jede Klassenarbeit ist eine Datei unter `material/klassenarbeiten/<name>.json`: Datum, Fach, Titel, die Module der Arbeit und der Spickzettel.
- Der Spickzettel besteht aus Themen mit kurzen Stichpunkten: **Regel**, **Beispiel**, **typische Falle**. Jedes Thema verweist auf Regeln aus den Modulen.
- **Ab dem Vortag** der Arbeit (und am Tag selbst) erscheint auf dem Startbildschirm der Button **„Spickzettel“**.
- Oben steht der Block **„Darauf musst du achten“**: die 3 Themen mit den meisten falschen Antworten aus der Statistik, jeweils mit ihrer Falle.
- Gut lesbar auf dem iPad: große Schrift, keine langen Texte. Die Prüfung vor dem Build lässt höchstens 120 Zeichen pro Stichpunkt zu.
- Später legt der Eltern-Bereich Arbeiten auch direkt in der App an.

## Motivation

- **Punkte (XP):** 10 pro richtiger Antwort, Bonus für eine fehlerfreie Runde.
- **Level** nach XP-Schwellen, **Tages-Serie** ab mindestens 1 Runde pro Tag.
- **Abzeichen,** z. B. „7 Tage am Stück“, „erstes Modul gemeistert“, „Probearbeit mit 1“.
- **Belohnungen:** Die Eltern legen Ziel und Belohnung fest, z. B. 7-Tage-Serie gibt 30 Minuten extra Zocken. Das Kind sieht „freigeschaltet“, die Eltern haken „eingelöst“ ab.

## Eltern-Bereich

- Geschützt mit 4-stelliger PIN.
- **Übersicht:** Lernzeit pro Tag, Trefferquote pro Fach und Regel, die häufigsten Fehler und der Verlauf bis zur Arbeit.
- **Einstellungen:** Profile, Klassenarbeiten, Belohnungen, Notenschlüssel, Rundenlänge.
- **Backup:** Export und Import als Datei, bis der Sync kommt.

## Profile

Mehrere Profile mit Spitzname und Avatar, jedes mit eigenem Fortschritt. Es werden keine echten Namen und keine persönlichen Daten gespeichert.

## Design

- Große Tippflächen (mindestens 48 px), große Schrift, iPad quer und hoch.
- Hell- und Dunkelmodus, ruhige Farben, altersgerecht für die 7. Klasse. Schalter auf dem Startbildschirm: Automatisch (wie das iPad), Hell oder Dunkel – pro Gerät gespeichert.
- **Modul zurücksetzen:** Knopf unten auf der Modulseite mit Sicherheitsfrage. Löscht Fortschritt, Fehlerheft und Statistik nur dieses Moduls für dieses Kind. Wandert in Phase 5 in den Eltern-Bereich (PIN), damit Fehler nicht einfach weggezaubert werden.
- Sofortiges Feedback: grün – richtig, rot – falsch gesetzt, orange – hat gefehlt.

## Phasen

| Phase | Inhalt | Ergebnis |
|---|---|---|
| 1 | Gerüst, PWA, Profile, Modul-Lader, Typen `komma`, `auswahl`, `richtigfalsch`, Merkzettel, Hosting | erste Version läuft auf dem iPad |
| 2 | Lernkartei, Fortschritt pro Regel, restliche Aufgabentypen, Vorlesen, Merksprüche, „Erklär's mir anders“, Fehlerheft, Fokus-Timer, Mathe-Generator | richtiges Lernen über mehrere Tage |
| 3 | Klassenarbeits-Modus, Countdown, Spickzettel, Probearbeit mit Note | gezielte Vorbereitung auf Arbeiten |
| 4 | XP, Level, Tages-Serie, Abzeichen, Belohnungen | Motivation |
| 5 | Eltern-Bereich mit PIN, Statistiken, Backup | Überblick für die Eltern |
| 6 | Supabase-Sync, Eltern-Übersicht auf dem Handy | Statistiken von überall |

**Erste Module:** Kommasetzung, Zeitformen und Nebensätze (vorangestellt, eingeschoben, nachgestellt). Claude schreibt sie im Chat als JSON-Dateien, sobald Phase 1 steht.

## Vorbereitung am PC

- [ ] Claude Desktop-App öffnen und zum Bereich „Code“ wechseln
- [ ] Node.js (LTS) installieren
- [ ] Git installieren
- [ ] GitHub-Konto anlegen, falls noch keins da ist
- [x] Einen leeren Projektordner anlegen (hier: `Documents\LernApp`)

Beim Installieren hilft Claude Code auch selbst.
