# Lern-App – To-do

Stand: 2026-12-17

Alles, was in der Lern-App noch umgesetzt wird. Claude Code arbeitet die Punkte in dieser Reihenfolge ab; der Gesamtplan steht in `PLAN.md`.

## Reihenfolge

Stand 17.12.2026. ✅ erledigt · ◐ teilweise · ⏳ offen. Diese Datei und das Claude-Dokument „Lern-App – To-do“ haben denselben Inhalt; diese Datei ist die gültige Fassung für Claude Code.

**Phase A – stabil laufen**

1. ✅ **Bugs:** Fehler-Auswertung der Probearbeit (Abschnitt 12) und abgelaufene Klassenarbeiten (Abschnitt 21)
2. ⏳ **Alle Fächer stabil** – vorhandene Module fehlerfrei, Standard-Aufgabenpool nach Lehrplan (Abschnitt 15), Stand aus dem Schulportal (Abschnitt 18)
3. ✅ **Lernzeit-Messung** (Abschnitt 11)
4. ◐ **Tipp-System** (Abschnitt 20) – zwei Tipps + Lösung mit Wartezeit live seit 1.2.0; gekaufte Tipps erst mit dem Belohnungssystem
5. ◐ **Probearbeiten jedes Mal anders** (Abschnitt 12) – offen: Markdown-Tests in Pools, Satzbanken, Tests
6. ◐ **Kalender für Klassenarbeiten** (Abschnitt 13) – offen: Foto-Frage beim Anlegen (kommt mit Abschnitt 16)
7. ✅ **Eltern-Bereich mit PIN** (Abschnitt 22)

**Phase B – Alltag erleichtern**

8. ✅ **Stundenplan in der App** (Abschnitt 17, Unterpunkt)
9. ⏳ **Schulportal-Sync** (Abschnitt 19)
10. ◐ **Fotofunktion: Lernzettel fotografieren → Aufgaben** (Abschnitt 16) – App-Teil fertig (Fotos aufnehmen und weitergeben, Modul-Datei einlesen mit Vorschau); offen: wie aus den Fotos automatisch ein Modul wird
11. ◐ **Organisation und Heftführung üben** (Abschnitt 23) – Abend-Check fertig, als Nächstes Lernplan

**Phase C – Design**

12. ✅ **Design C umsetzen** (Abschnitt 17) – live seit 1.2.0 (17.12.2026); offen nur noch iPad-Durchsicht und die Zusatzfunktionen aus den Vorlagen

**Phase D – ganz zum Schluss**

13. ◐ **Belohnungssystem** (Abschnitte 1–10) – schlanke Version fertig (1.2.0): Tagesziel, Serie mit freiem Tag, Abzeichen. Münzen, Shop, echte Belohnungen und gekaufte Tipps (Abschnitt 20) erst, wenn sich das bewährt.
14. ⏳ **Sammelkarten** als Bonus (Abschnitt 14)

## Grundidee Belohnungssystem

- Alles läuft lokal in der App (localStorage), kein Server, keine Zusatzkosten: **0 €**.
- Zwei Werte: **XP** (nur für Level, wird nie ausgegeben) und **Münzen** (werden im Shop ausgegeben).
- Münzen gibt es fürs Lernen. Die wichtigste echte Belohnung ist **Qustodio-Extrazeit**, die ein Elternteil nach Bestätigung von Hand in der Qustodio-Eltern-App einträgt.
- Tägliche Aufgaben sorgen für einen festen Rhythmus, ein Streak hält ihn bei der Stange.

## 1. Tägliche Aufgaben (Daily Quests)

Jeden Tag 3 zufällige Aufgaben aus einem Pool, Reset um Mitternacht.

| Aufgabe | Münzen | XP |
|---|---|---|
| Löse 15 Aufgaben richtig | 10 | 20 |
| Mach die fällige Wiederholungsrunde | 10 | 20 |
| Schaffe ein Modul mit mind. 80 % | 15 | 30 |
| Übe 10 Minuten aktiv | 10 | 20 |
| Fehler-Runde: 5 alte Fehler richtig lösen | 15 | 30 |
| Neues Thema anfangen (1 Runde) | 10 | 20 |

- **Alle 3 erledigt → Tagesbonus:** +15 Münzen und eine kleine „Truhe“ (Zufall: 5–25 Münzen oder ein Avatar-Teil).
- Ziel: Ein normaler Lerntag bringt etwa **50 Münzen**.

## 2. Münzen pro Aufgabe

- Richtige Antwort: 1 Münze
- Richtige Antwort in einem Schwach-Thema: 2 Münzen
- Gemeisterte Aufgaben (z. B. 5× in Folge richtig) bringen 0 Münzen, damit nicht das Leichte gefarmt wird
- **Tageslimit:** max. 80 Münzen pro Tag aus allen Quellen

## 3. Streak

- Ein Tag zählt, wenn mindestens 1 Daily Quest erledigt ist.
- Meilensteine: 3 Tage +10, 7 Tage +30, 14 Tage +60, 30 Tage +150 Münzen und ein Abzeichen.
- **Streak-Schutz:** 1 Freeze pro Woche automatisch (für Krankheit, Ausflug, Wochenende). Weitere Freezes im Shop für 30 Münzen.

## 4. Wochen- und Sonder-Boni

- **Wochentruhe:** an 5 von 7 Tagen alle Daily Quests erledigt → +100 Münzen.
- **Klassenarbeits-Modus:** 3 Tage vor einer eingetragenen Arbeit doppelte Münzen für das passende Thema.
- **Gute Note:** Note eintragen, Eltern bestätigen per PIN → Bonus (z. B. 1 = 150, 2 = 100, 3 = 50 Münzen).

## 5. Level

- XP aus Aufgaben und Quests, Level-Kurve: Level n braucht 100 × n XP.
- Jedes Level schaltet etwas Virtuelles frei (Avatar-Teil, Farbe, Titel). Kostet nichts und motiviert trotzdem.

## 6. Shop

**Virtuell (kostenlos für euch):**

- Avatar-Teile, Farbthemes für die App, Titel/Abzeichen, Konfetti-/Erfolgs-Effekte

**Echt (braucht Eltern-Bestätigung, Preise im Eltern-Bereich änderbar):**

| Belohnung | Preis | Limit |
|---|---|---|
| 15 Min. Extra-Bildschirmzeit (Qustodio) | 60 Münzen | max. 30 Min./Tag, 2 Std./Woche |
| Wunschessen aussuchen | 200 Münzen | 1×/Woche |
| Filmabend: Film aussuchen | 150 Münzen | 1×/Woche |
| 30 Min. später ins Bett (Wochenende) | 150 Münzen | 1×/Woche |
| Optional: 1 € Taschengeld-Extra | 250 Münzen | frei |

Rechnung: Bei ~50 Münzen am Tag reicht das für knapp 15 Min. Extrazeit täglich, oder man spart für die größeren Sachen. Nach 1–2 Wochen nachjustieren.

## 7. Einlösen (Qustodio-Ablauf)

Qustodio lässt sich nicht automatisch ansteuern, deshalb läuft es über Gutscheine:

1. Kind kauft „15 Min. Extrazeit“ → App erstellt einen **Gutschein** mit Status *offen*.
2. Auf der Startseite und im Eltern-Bereich erscheint ein Hinweis „1 Gutschein offen“.
3. Elternteil trägt die Extrazeit in der Qustodio-Eltern-App ein (geht nur, wenn ein Tageslimit gesetzt ist; gilt nur für den aktuellen Tag).
4. Im Eltern-Bereich (PIN) auf **Erledigt** oder **Abgelehnt** tippen. Bei *Abgelehnt* gibt es die Münzen zurück.

## 8. Fairness und Schutz

- Münzen nur für richtige Antworten, mit Tageslimit
- **Anti-Raten:** sehr schnelle Antworten (< 1,5 s) mit hoher Fehlerquote bringen keine Münzen
- Eltern-PIN für Preise, Limits, Einlösen und Noten
- **Datum-Trick abfangen:** letztes Nutzungsdatum speichern; springt das Datum zurück, gibt es keine Quests/Belohnungen
- **Daten sichern:** Safari kann Website-Daten nach längerer Nichtnutzung löschen. Deshalb die App als Web-App auf den Home-Bildschirm legen und im Eltern-Bereich **Export/Import** (Backup-Code oder Datei) einbauen
- Transaktions-Log für alles, was Münzen bewegt (taugt gleich für die Statistiken)

## 9. Technik (für Claude Code)

Datenmodell (TypeScript, gespeichert mit Versionsnummer):

```ts
type Wallet = { coins: number; xp: number; level: number };
type DailyState = { date: string; questIds: string[]; done: string[]; bonusClaimed: boolean; coinsToday: number };
type Streak = { current: number; best: number; lastActiveDate: string; freezes: number };
type ShopItem = { id: string; name: string; price: number; kind: 'virtual' | 'real'; limitPerDay?: number; limitPerWeek?: number };
type Redemption = { id: string; itemId: string; createdAt: string; status: 'offen' | 'erledigt' | 'abgelehnt' };
type Tx = { at: string; amount: number; reason: string };
```

Vorgeschlagene Dateien:

- `src/rewards/engine.ts` – Regeln zum Verdienen (pro Aufgabe, Limits, Anti-Raten)
- `src/rewards/quests.ts` – Quest-Pool, Tagesauswahl, Reset
- `src/rewards/streak.ts` – Streak, Freezes, Meilensteine
- `src/rewards/shop.ts` – Shop, Limits, Gutscheine
- `src/rewards/storage.ts` – Speichern, Migration, Export/Import
- UI: Tagesübersicht auf der Startseite, Shop-Seite, Eltern-Bereich-Erweiterung

## 10. Umsetzungs-Checkliste

- [ ] Datenmodell + Speicherung (Versionsnummer, Export/Import)
- [ ] Münzen/XP für richtige Antworten, Tageslimit, Anti-Raten
- [ ] Daily Quests + Mitternachts-Reset + Tagesbonus/Truhe
- [ ] Streak + Freeze + Meilensteine
- [ ] Startseite: Tagesübersicht (Quests, Münzen, Streak)
- [ ] Level + virtuelle Freischaltungen
- [ ] Shop (virtuell)
- [ ] Shop (echt) + Gutscheine + Eltern-Bereich mit PIN
- [ ] Wochentruhe, Klassenarbeits-Bonus, Noten-Bonus
- [ ] Preise nach 1–2 Wochen Testlauf anpassen

## 11. Lernzeit-Messung

Die App misst die aktive Lernzeit pro Modul und zeigt sie live und in der Statistik an. Sie gehört zum ersten Umsetzungsschritt, weil Quests („10 Minuten aktiv“), Statistiken und Eltern-Bereich darauf aufbauen.

**Anzeige im Modul:** oben klein „Heute: 12:34“ plus die Zeit der aktuellen Runde.

**Nur aktive Zeit zählt:**

- Pause nach 60 s ohne Eingabe, weiter bei der nächsten Eingabe
- Stopp, wenn die App in den Hintergrund geht oder das iPad gesperrt wird (Page Visibility API)
- Sitzungen unter 10 s werden verworfen

**Statistik-Seite (Kind und Eltern-Bereich):**

- Zeit pro Modul: heute, diese Woche, gesamt
- Wochenbalken: Lernminuten pro Tag
- Ø Zeit pro Aufgabe je Modul (zeigt, wo es hakt)
- Vor Klassenarbeiten: geübte Zeit für das Thema, z. B. „schon 1 Std. 20 Min.“

**Datenmodell:**

```ts
type Session = { id: string; moduleId: string; start: string; activeMs: number; tasks: number; correct: number };
```

Datei: `src/stats/timer.ts` (Timer, Inaktivität, Sichtbarkeit) und `src/stats/sessions.ts` (Speichern, Auswertung).

- [x] Timer mit Inaktivitäts-Pause und Sichtbarkeits-Stopp
- [x] Sitzungs-Log speichern (Export/Import kommt mit dem Backup im Eltern-Bereich)
- [x] Live-Anzeige im Modul
- [x] Statistik-Seite: pro Modul, Wochenbalken, Ø Zeit pro Aufgabe
- [x] Gleiche Zahlen im Eltern-Bereich (Lernzeit 14 Tage, Trefferquote pro Fach, schwierige Regeln)

## 12. Probearbeiten: jedes Mal anders

Jede Probearbeit wird neu zusammengestellt, sodass keine zwei gleich sind. Die Aufgaben kommen aus Pools und Generatoren statt aus fertigen Tests.

**So entsteht die Abwechslung:**

- **Aufgaben-Pools pro Thema:** viel mehr Aufgaben als eine Arbeit braucht (Faustregel: mind. 3–5× so viele). Die Markdown-Tests in `material/klassenarbeiten` werden zu Pools zerlegt, nicht 1:1 abgespielt.
- **Generatoren mit Zufallswerten:** Mathe-Aufgaben aus Vorlagen mit neuen Zahlen (z. B. Brüche, Prozent, Gleichungen), inkl. automatisch berechneter Lösung. Bei Deutsch/Englisch: Satzbanken, aus denen Sätze gezogen werden.
- **Mischen:** Reihenfolge der Aufgaben und der Antwortmöglichkeiten wird jedes Mal neu gemischt.
- **Keine Wiederholung:** die Aufgaben der letzten 3 Probearbeiten zum selben Thema werden ausgeschlossen, solange der Pool groß genug ist.
- **Abdeckung:** jede Probearbeit enthält jedes Unterthema der Klassenarbeit mind. einmal, damit trotz Zufall nichts fehlt.
- **Schwächen gewichtet:** bis zu 30 % der Aufgaben aus Themen mit vielen Fehlern.
- **Seed speichern:** jede Probearbeit bekommt eine Kennung, damit man sie hinterher genau so wieder ansehen und besprechen kann.
- **Lösungen getrennt:** Lösungsblatt erst nach Abgabe, auf eigener Seite.

```ts
type PracticeTest = { id: string; seed: number; topicIds: string[]; itemIds: string[]; createdAt: string; score?: number };
```

Dateien: `src/exam/pool.ts` (Pools, Ausschluss, Gewichtung), `src/exam/generators/` (Aufgaben-Generatoren pro Fach), `src/exam/builder.ts` (Probearbeit zusammenstellen).

- [ ] Vorhandene Markdown-Tests in Aufgaben-Pools umwandeln
- [x] Generatoren für Mathe (Zufallszahlen + Lösung)
- [ ] Satzbanken für Deutsch/Englisch
- [x] Builder: Abdeckung, Mischen, Ausschluss der letzten 3, Schwächen-Gewichtung
- [x] Seed/Kennung speichern + Ansicht alter Probearbeiten (komplette Auswertung wird gespeichert)
- [x] Warnung, wenn ein Pool zu klein für Abwechslung ist

### Fehler-Auswertung nach der Abgabe (Bug, zuerst beheben)

**Bekanntes Problem:** Nach einer Probearbeit werden die Fehler nicht richtig angezeigt, und die richtige Lösung fehlt.

**So soll es aussehen:**

- Nach „Abgeben“ kommt eine Auswertungsseite mit **jeder** Aufgabe: Aufgabe, eigene Antwort, richtig/falsch (grün/rot) und bei Fehlern die **richtige Lösung** direkt darunter.
- Wo sinnvoll eine kurze Erklärung (z. B. die Kommaregel oder der Rechenweg).
- Oben: Punkte, Prozent, Note-Schätzung und ein Filter „Nur Fehler anzeigen“.
- Jede falsche Aufgabe landet automatisch im Pool der Fehler-Runde.
- Die Auswertung bleibt gespeichert und ist über die Kennung der Probearbeit später wieder abrufbar.

**Mögliche Ursachen, die Claude Code prüfen soll:**

- Antworten werden zu streng verglichen (Leerzeichen, Groß-/Kleinschreibung, Satzzeichen, 0,5 vs. 0.5 vs. 1/2)
- Die richtige Lösung wird beim Zusammenstellen der Probearbeit nicht mitgespeichert (v. a. bei generierten Aufgaben)
- Die Antworten des Kindes gehen beim Abgeben verloren, weil der Zustand zurückgesetzt wird
- Die Auswertung zeigt nur die Punktzahl, aber nicht die einzelnen Aufgaben

- [x] Ursache finden und beheben (eigene Antwort wurde nicht gespeichert)
- [x] Auswertungsseite mit eigener Antwort, richtig/falsch und Lösung (Filter „Alle / Nur Fehler“)
- [x] Toleranter Antwort-Vergleich (Normalisierung) pro Aufgabentyp (Zahlen im Lückentext: 0,5 = 0.5 = 1/2, Einheit darf fehlen)
- [x] Fehler automatisch in den Pool der Fehler-Runde
- [ ] Tests: je Aufgabentyp eine richtige und eine falsche Antwort durchspielen

## 13. Kalender für Klassenarbeiten

Klassenarbeiten werden direkt in der App über einen Kalender eingetragen statt nur als JSON-Datei unter `material/klassenarbeiten`. Countdown, Tagesplan und Probearbeit funktionieren dann automatisch auch für eingetragene Arbeiten.

- **Monatsansicht** als eigene Seite (oder aufklappbar auf der Startseite); Tage mit Arbeit farbig nach Fach, Lerntage mit Punkt.
- **Tag antippen** → Formular: Fach, Titel, Themen per Häkchen aus den vorhandenen Modulen des Fachs.
- **Eingetragene Arbeit antippen** → bearbeiten, verschieben, löschen; nach der Arbeit Note eintragen (→ Noten-Bonus).
- **Speichern** in der App-Datenbank (`src/lib/db.ts`, Dexie), zusätzlich zu den JSON-Dateien; beide Quellen werden zusammengeführt.
- **Spickzettel:** bei Kalender-Arbeiten automatisch aus den Regeln der gewählten Module; handgeschriebene Spickzettel weiter über die JSON-Datei.
- Eintragen und Löschen optional hinter Eltern-PIN.

- [x] Datenmodell: `Klassenarbeit` aus der DB, gleiche Form wie aus JSON (`src/lib/types.ts`)
- [x] Zusammenführen von DB- und JSON-Arbeiten in `src/lib/content.ts` / `klassenarbeit.ts`
- [x] Kalender-Seite mit Monatsansicht und Markierungen
- [x] Formular zum Anlegen/Bearbeiten/Löschen
- [x] Automatischer Spickzettel aus Modul-Regeln
- [x] Note nach der Arbeit eintragen

## 14. Bonus für später: Sammelkarten

Kommt erst, wenn die App mit allen Fächern stabil läuft. Die Karten bauen auf Münzen, XP und Truhen auf, deshalb muss dafür nichts am Kern umgebaut werden.

**Stil:** düstere Gothic-Sci-Fi mit eigenen Kreaturen und Fraktionen, z. B. „Orden der Kommaregeln“ gegen „Schwarm der Rechtschreibfehler“. Keine Original-Warhammer-Figuren oder -Logos.

| Seltenheit | Rahmenfarbe | Drop-Chance | Effekt |
|---|---|---|---|
| Gewöhnlich | Grau | 60 % | keiner |
| Selten | Blau | 25 % | leichter Rand-Glanz |
| Episch | Lila | 12 % | Schimmer |
| Legendär | Gold | 3 % | Glitzern + Aufdeck-Animation |

**Woher kommen Karten:**

- Tagestruhe (alle 3 Daily Quests erledigt)
- Wochentruhe und Level-Aufstiege (mind. „Selten“)
- Klassenarbeits-Endboss besiegt bzw. gute Note → garantiert „Episch“ oder besser
- **Foto-Karten:** eigene bemalte Minis fotografieren, Eltern bestätigen per PIN → neue Karte

**Aufbau einer Karte:** feste SVG-Vorlage (Rahmen, Name, Seltenheit, ATK/DEF, Fach). Nur das Motiv in der Mitte wird getauscht: gezeichnet (SVG), generiert oder Foto. Am Anfang reichen Platzhalter.

**Doppelte Karten:** in Münzen umtauschen (Gewöhnlich 2, Selten 5, Episch 15, Legendär 50).

- [ ] Datenmodell: Card, Sammlung, Drop-Tabelle
- [ ] SVG-Kartenvorlage mit 4 Seltenheitsrahmen
- [ ] Sammelalbum-Seite (gesammelt / fehlt, Fortschritt pro Set)
- [ ] Truhen-Öffnen mit Aufdeck-Animation
- [ ] Foto-Karten im Eltern-Bereich anlegen
- [ ] Erstes Set mit 12–20 Karten (Motive nach und nach)

## 15. Standard-Aufgabenpool pro Fach (nach Lehrplan)

Jedes Fach bekommt einen Grundstock an Fragen und Aufgaben, der den Stoff der 7. Klasse abdeckt, unabhängig von einzelnen Klassenarbeiten. Damit kann jederzeit geübt werden, und Probearbeiten haben genug Material für Abwechslung (Abschnitt 12).

**Stand jetzt:** Inhalte gibt es nur für Deutsch (3 Module), Mathe (4), Englisch (1) und Musik (1).

**Grundlage:**

- Kerncurriculum des Bundeslands (Sekundarstufe I, passende Schulform, Jahrgang 7/8). Für Deutsch, Mathe und Englisch liegt es lokal als JSON unter `material/` (nicht im Git), mit Links zu allen PDFs in der README. Englisch: Das Kerncurriculum nennt keine Grammatik und keine Vokabeln, die müssen aus dem Schulbuch kommen.
- Besser noch: Stoffverteilungsplan / Schulcurriculum der Schule oder die Themenübersicht der Lehrkräfte, falls verfügbar
- Inhaltsverzeichnisse der Schulbücher, die tatsächlich benutzt werden

**Pro Fach:**

1. Themenliste für das Schuljahr anlegen (Halbjahr 1 / 2), als `material/lehrplan/<fach>.json` (nicht unter `src/content`, sonst lädt die App die Datei als Modul); Buchfotos unter `material/schulbuecher/<fach>/`. Fertig: Biologie, Religion, Spanisch (Arbeitsheft), Deutsch-Rechtschreibung, Englisch (Workbook)
2. Pro Thema ein Modul mit Regeln, Erklärung und Aufgaben in 3 Schwierigkeitsstufen
3. Ziel pro Thema: mind. 30–50 Aufgaben bzw. ein Generator (Mathe), damit Probearbeiten nicht wiederholen
4. Mix aus Aufgabentypen: Auswahl, Lückentext, freie Eingabe, Zuordnen, Karteikarten
5. Abdeckungs-Übersicht: welche Lehrplan-Themen schon Module haben und welche fehlen (auch im Eltern-Bereich sichtbar)

**Reihenfolge der Fächer:** Hauptfächer zuerst (Deutsch, Mathe, Englisch), dann die Nebenfächer mit Klassenarbeiten bzw. Tests.

- [ ] Fehlende Inhaltsverzeichnisse fotografieren (liegen in der Schule): Mathebuch, Deutschbuch, Englisch-Schülerbuch Lighthouse 3, Spanisch-Schülerbuch ¿Qué pasa? 1; dazu klären, welche Kapitel Bio und Religion in Klasse 7 drankommen
- [ ] Themenliste pro Fach (`material/lehrplan/<fach>.json`), dazu klären, welche Kapitel in Klasse 7 drankommen
- [ ] Abdeckungs-Übersicht in der App (Thema → Modul vorhanden / fehlt)
- [ ] Deutsch: fehlende Themen als Module
- [ ] Mathe: fehlende Themen als Module + Generatoren
- [ ] Englisch: fehlende Themen als Module (Grammatik, Vokabeln pro Unit)
- [ ] Nebenfächer nach Bedarf
- [ ] `scripts/check-content.ts` erweitern: Mindestanzahl Aufgaben pro Thema prüfen

**Klasse 6, Gymnasium Niedersachsen (Probemodule, 17.12.2026):** je ein Modul mit 12–16 Aufgaben zu einem Kernthema aus dem Kerncurriculum (`material/kerncurriculum-niedersachsen/`): Deutsch (Wortarten), Mathe (Brüche), Englisch (simple present / present progressive), Biologie (Wirbeltiere), Erdkunde (Orientierung), Geschichte (Rom), Religion (Kirchenjahr), Werte und Normen, Kunst (Farbenlehre), Französisch, Spanisch, Latein (erste Schritte). Musik gab es schon.

- [ ] Rückmeldung vom Kind der 6. Klasse abwarten: passen Themen und Schwierigkeit?
- [ ] Zweite Fremdsprache klären (Französisch, Spanisch oder Latein) und dort nach dem Schulbuch weitermachen
- [ ] Module auf 30–50 Aufgaben ausbauen
- [ ] Filter nach Bundesland/Schulform: Im Moment sieht jedes Profil der Klasse 6 diese Module, egal welches Bundesland

## 16. Fotofunktion: Lernzettel fotografieren → Aufgaben

**Idee:** Das Kind fotografiert am iPad oder Handy selbst Arbeitsblätter, Hefteinträge oder Buchseiten. Daraus macht die App sofort ein Lern-Modul mit Merkzettel, Regeln, Übungsaufgaben und Probearbeit, und hängt es an die passende Klassenarbeit.

**So funktioniert es:**

1. **Foto aufnehmen:** Knopf „📷 Lernzettel fotografieren“ öffnet direkt die Kamera (`<input type="file" accept="image/*" capture="environment">`). Ein so aufgenommenes Foto landet nicht in der Fotos-App, es existiert nur im Arbeitsspeicher der App.
2. **Verkleinern:** Die App verkleinert das Foto im Speicher (z. B. auf ca. 1600 px Breite, JPEG), damit es schnell hochlädt. Mehrere Fotos (Seiten) pro Arbeit möglich.
3. **Auswerten:** Das Foto geht verschlüsselt an einen kleinen eigenen Dienst im Internet (Serverless-Funktion, z. B. Supabase Edge Function oder Cloudflare Worker). Der schickt es an die Claude-KI mit dem Auftrag: „Lies den Stoff und erstelle ein Modul im Format der Lern-App“ (Regeln, Beispiele, Merksprüche, 30–50 Aufgaben aller Typen).
   - Warum ein eigener Dienst: Der KI-Schlüssel (kostet Geld) darf nicht in der App stecken, weil die App öffentlich auf GitHub Pages liegt.
4. **Prüfen:** Die Antwort wird wie jedes Modul automatisch geprüft (`src/lib/validate.ts`). Fehlerhafte Aufgaben fliegen raus.
5. **Speichern:** Das neue Modul wird in der App-Datenbank des Profils gespeichert (Dexie, neue Tabelle `eigeneModule`), nicht im öffentlichen Git. Die App behandelt es wie ein normales Modul: üben, Fehlerheft, Probearbeit, Spickzettel, Lernzeit.
6. **Foto weg:** Das Foto wird nirgends gespeichert, weder auf dem Gerät noch im Dienst. Nach der Auswertung wird es verworfen. Nur der erzeugte Lernstoff bleibt.
7. **Kontrolle:** Vor dem Speichern sieht man eine Vorschau („Das habe ich erkannt: …“) und kann Aufgaben löschen oder das Modul umbenennen. Kennzeichnung in der App: „📷 aus Foto erstellt“.

**Was dazu nötig ist:**

- Ein Konto beim KI-Anbieter mit Zahlungsmittel (kostet pro Foto etwas; genaue Kosten vor dem Bau klären) und ein Monats-Limit
- Der kleine Dienst (einmal einrichten; passt zu Phase 6, Supabase)
- Schutz vor Missbrauch: Zugang nur mit einem App-Code, Tageslimit pro Gerät, Eltern-PIN fürs Freischalten
- Datenschutz: Auf Fotos dürfen keine Namen stehen (Hinweis vor der Aufnahme); die KI-Anfrage speichert nichts dauerhaft

**Im Kalender:** Nach dem Eintragen einer neuen Arbeit fragt die App: „Möchtest du gleich ein Foto von den Lerninhalten machen?“ → Ja: Kamera auf, das erzeugte Modul wird automatisch als Thema an die Arbeit gehängt (Spickzettel, Tagesplan, Probearbeit). Nein: wie bisher Themen ankreuzen.

**Ohne Netz:** Hinweis „Kein Netz – Foto später nochmal machen“; das Foto wird nicht heimlich zwischengespeichert.

**Optional:** Das Original-Foto zusätzlich privat für die Eltern ablegen (z. B. Supabase-Speicher; das iPad darf nur hochladen, nicht lesen oder löschen). Offene Frage an die Eltern: Soll das Kind seine Fotos in der App wieder ansehen dürfen (nur lesen)?

**Ohne Internet-Dienst (Zwischenlösung, geht schon jetzt):** Fotos auf dem Rechner in `material/` ablegen, Claude Code baut daraus das Modul.

- [ ] Kosten und Anbieter-Konto klären, Monats-Limit festlegen
- [ ] Kleinen Dienst einrichten (Schlüssel geheim, App-Code, Tageslimit)
- [x] Kamera-Knopf + Verkleinern im Speicher (Foto nie auf dem Gerät speichern)
- [ ] KI-Auftrag: Foto → Modul im App-Format, mit automatischer Prüfung
- [x] Eigene Module pro Profil in der Datenbank (`eigeneModule`), überall wie normale Module nutzbar
- [x] Vorschau mit Bearbeiten/Löschen vor dem Speichern
- [x] Kalender: nach dem Anlegen einer Arbeit „Gleich ein Foto von den Lerninhalten machen?“
- [x] Mehrere Fotos pro Arbeit, später weitere Fotos nachreichen
- [x] Eigene Module ins Backup (Export/Import) aufnehmen (automatisch, die Sicherung nimmt alle Tabellen)
- [x] Zwischenweg ohne Kosten: Fotos über das Teilen-Menü an die Eltern, Claude Code baut daraus die Modul-Datei, das Kind liest sie auf der Seite „Lernzettel“ ein (bleibt privat, nie im Git)
- [ ] Entscheiden, wie die Auswertung später automatisch läuft (Schlüssel im Eltern-Bereich oder eigener Dienst) – nur der Schritt „Fotos senden“ wird dann ausgetauscht

## 17. Neues Design der Startseite (zuletzt)

Entwürfe liegen im Claude-Konto: Artefakt „Lern-App – Startseite Entwürfe“ (vom Handy, 16.12.2026) mit drei Varianten: „Ruhig und klar“, „Bunt“, „Dunkel“. Echte Namen aus den Entwürfen kommen nicht in die App.

Ideen aus dem Entwurf:

- Kopfzeile mit Datum, Begrüßung und Knöpfen: Kalender (mit Zahl anstehender Arbeiten), Statistik, Spickzettel, Kamera, Hell/Dunkel, Schloss für den Eltern-Bereich
- Große Kachel „Nächste Arbeit“ mit Countdown und „Probearbeit starten“
- Kachel „Heute in der Schule“ (Stunden des Tages aus dem Stundenplan, mit Hinweis wie „Englisch-Test kommt – kurz wiederholen?“)
- Kachel „Lernzeit“ mit heute, Wochenbalken und Wochensumme
- Fächer als Kacheln mit Anzahl Module und Fortschrittsbalken, dazu Kachel „Lernzettel fotografieren“

**Vorgehen:** erst Design-System als Tokens einbauen, dann Seite für Seite umbauen (Startseite → Modulseite → Runde → Auswertung → Kalender → Statistik → Spickzettel → Probearbeit → Eltern-Bereich), nach jeder Seite auf dem iPad hoch und quer testen. Optional mit dem Claude-Code-Plugin „Frontend Design“ (`/plugin install frontend-design@claude-plugins-official`), das sich an das Design-System halten muss.

**Grundsätze:** Tippflächen mind. 44 px, wenig Text pro Bildschirm, klare Rückmeldung bei richtig/falsch, Animationen sparsam und mit „Bewegung reduzieren“, alles auch hochkant nutzbar. Kalender, Hell/Dunkel, Statistik, Spickzettel, Kamera und Eltern-Schloss als feste, gut sichtbare Button-Leiste auf jeder Seite.

**Alle Design-Unterlagen liegen im Projekt unter `docs/design/`** (zuerst `docs/design/README.md` lesen): Design-System mit Regeln und Tokens, App-Icon und 13 Seitenvorlagen als Bild und HTML. Die claude.ai-Links unten sind nur für die Eltern sichtbar.

- [x] Variante auswählen: **C – Dunkel & Gaming** (dunkler Grund, Orange als Akzent, Schrift Oxanium für Überschriften, Inter für Text; Entscheidung 17.12.2026)
- [x] Design-System übernehmen (17.12.2026, live in 1.2.0): Claude-Artefakt „Lern-App Design-System (C – Dunkel)“ (https://claude.ai/artifact/Cs8cwwB5oo6P8nfvdWvCLR) – Farben Dunkel/Hell, Schrift Oxanium + Inter, Buttons mit Zuständen, Verlauf/Leuchten-Regeln, Animationen, App-Icon. Tokens als CSS-Variablen in `src/styles/tokens.css`, Fachfarben in `src/lib/faecher.ts` darauf umstellen
- [x] Vorlagen für die anderen Seiten umgesetzt (17.12.2026): „C – Übungsrunde mit Tipp“, „C – Übungsrunde: falsche Antwort“, „C – Runde geschafft“, „C – Kalender“, „C – Statistik“, „C – Modulseite“, „C – Spickzettel“, „C – Probearbeit“, „C – Eltern-PIN“, „C – Eltern-Bereich“, „C – Startseite hell“ (Hell-Variante), „C – Startseite hochkant“ (iPad hochkant)
- [x] Vorlage für die Startseite: Artboard „C verfeinert (gewählt)“ im Artefakt „Lern-App – Startseite Entwürfe“; App-Icon aus dem Artboard „App-Icon“ als PNG 180/192/512 px
- [x] Stundenplan in der App (pro Profil, ohne Schul- und Lehrkraft-Namen) – Karte „Morgen hast du …“ mit Übungsvorschlägen
- [x] Startseite nach Entwurf umbauen (iPad hoch und quer, Hell/Dunkel)
- [x] Alle übrigen Seiten und Aufgabentypen angeglichen, keine Emojis mehr außer den Avataren
- [x] Abzeichen-Bereich auf der Startseite verkleinern (jetzt nur Knopf in der Leiste + Tagesziel-Karte) – ist zu groß und zu prominent (17.12.2026). Lernen und nächste Arbeit sollen im Vordergrund stehen; Abzeichen z. B. als schmale Zeile/kleine Kachel mit Link zur Abzeichen-Seite

Noch offen aus den Vorlagen (sind neue Funktionen, nicht nur Aussehen):

- [ ] Auf dem iPad hoch und quer, hell und dunkel durchsehen
- [ ] Statistik: Umschalter Woche / Monat / Schuljahr und Knopf „Genau das üben“ bei „Hier hakt es noch“
- [ ] Eltern-Bereich: Reiter (Übersicht, Noten, Arbeiten, Profile, Daten), Kacheln „Zu erledigen“ und „Sicherung“, Karte „Lehrplan-Abdeckung“
- [x] Kamera-Knopf in der Leiste („Lernzettel“)

## 18. Stand aus Schulportal und Stundenplan (15.12.2026)

Stundenplan und aktuelle Themen liegen im Projekt: `material/stundenplan.json` und `material/schulportal/aktuelle-themen.json`. Belegt: Spanisch, evangelische Religion, AG Streitschlichter.

- [ ] Englisch-Schülerbuch Lighthouse 3 fotografieren – Class Test steht an
- [ ] Deutsch-Arbeit „Verben konjugieren“: Modul `zeitformen.json` prüfen und gezielt erweitern (starke Verben, Präteritum)
- [ ] Religion: Arbeitsblätter zur Kirchengeschichte (Ost-/Westkirche, Kreuzzüge, Inquisition) fotografieren – nicht im Kursbuch
- [ ] Wahlpflichtkurs Mi 7.–8. Stunde klären
- [ ] Buchfotos für Physik, PoWi, Kunst, Arbeitslehre (falls dort Arbeiten/Tests geschrieben werden)
- [ ] Aktuelle Themen regelmäßig aus dem Schulportal nachtragen (bis der Sync aus Abschnitt 19 läuft)

## 19. Schulportal-Sync (täglich automatisch)

Ein Skript auf dem PC liest täglich Klassenarbeiten und aktuelle Themen aus dem Schulportal Hessen und trägt sie in die App ein.

**Zuerst prüfen (Eltern):** Hat der Kalender im Schulportal einen Button „Exportieren“, „Abonnieren“ oder „iCal“? Dann reicht ein Abo-Link (.ics) für die Klassenarbeiten, ohne Login-Skript.

**Ablauf:** Windows-Aufgabenplanung startet das Skript täglich (z. B. 16:00) → Login mit dem Zugang des Kindes (Vorbild: Open-Source-App Lanis Mobile, github.com/alessioC42/lanis-mobile, bzw. npm-Bibliothek maria-hessen) → Kalender und „Mein Unterricht“ auslesen → neue Arbeiten in den App-Kalender, Themen in `aktuelle-themen.json` → Hinweis bei neuer Arbeit.

**Regeln:** Passwort nur in der Windows-Anmeldeinformationsverwaltung (Python `keyring`), nie im Code oder auf GitHub. Schulportal-Daten nie ins öffentliche Repo (`.gitignore`); aufs iPad erst über den Sync in Phase 6. Einmal täglich abfragen. Bei Fehlern klare Meldung im Protokoll.

- [ ] Kalender im Schulportal auf iCal-Export/Abo prüfen (Eltern)
- [ ] Skript: Login + Session, Passwort über `keyring`
- [ ] Kalender auslesen → Klassenarbeiten in die App-Daten
- [ ] „Mein Unterricht“ auslesen → `aktuelle-themen.json`
- [ ] Windows-Aufgabenplanung einrichten, Protokoll-Datei
- [ ] `.gitignore` für alle Schulportal-Daten
- [ ] Benachrichtigung bei neuer Arbeit

## 20. Tipp-System bei Aufgaben

Jede Aufgabe bekommt einen Tipp-Button mit gestuften Hilfen.

1. **Tipp 1 – Regel-Hinweis** (z. B. „Denk an die Kommaregel bei weil-Sätzen.“)
2. **Tipp 2 – halbe Lösung** bzw. der erste Rechenschritt
3. **Lösung zeigen** mit kurzer Erklärung; die Aufgabe kommt später wieder

**Regeln:** Übungsmodus: Tipps erlaubt, mit Tipp zählt die Aufgabe halb, mit Lösung gar nicht. Probearbeit: keine Tipps. Statistik zählt Tipps pro Regel → diese Themen kommen öfter in Wiederholung und Fehler-Runde, sichtbar im Eltern-Bereich. Tipps stehen in den Modul-Dateien (`tipps`, `erklaerung`); Mathe-Generatoren erzeugen sie aus dem Rechenweg; ohne eigenen Tipp gilt der Regel-Hinweis des Moduls. Später optional: „Tipp des Tages“.

**Phase D:** Tipps kosten Münzen – 3 Gratis-Tipps pro Tag, „Lösung zeigen“ immer gratis, bei 0 Münzen keine Sperre, Preise im Eltern-Bereich einstellbar.

- [x] Modul-Format um `tipps` erweitern (1–2 Texte, optional; `src/lib/types.ts`, `src/lib/validate.ts`)
- [x] Tipp-Button in der Runde mit 3 Stufen (Tipp, noch ein Tipp, Lösung zeigen); ohne eigenen Tipp erzeugt `src/lib/tipps.ts` ihn aus Regel und Aufgabentyp
- [x] Wertung: halbe Punkte mit Tipp, keine mit Lösung; Probearbeit hat keine Tipps
- [x] Mit Tipp rückt die Karte nicht vor (kommt bald wieder); Eltern-Bereich zählt Hilfen pro Regel
- [ ] Eigene Tipps für die vorhandenen Module ergänzen (wo der automatische Tipp zu schwach ist)
- [x] Automatische Tipps für Mathe-Generatoren (erster Rechenschritt, Lösung mit Rechenweg)
- Phase D (Tipps mit Münzen) entfällt – Belohnung bewusst ohne Münzen

## 21. Bug: Abgelaufene Klassenarbeiten wurden noch angezeigt

Gemeldet 16.12.2026 (Musik und Englisch tauchten nach dem Schreiben noch auf). Behoben am 17.12.2026.

- [x] Arbeiten verschwinden nach dem Schreiben von Startseite, Countdown und Tagesplan
- [x] Startseite fragt danach nach der Note
- [ ] Vergangene Arbeiten im Kalender ausgegraut statt versteckt (prüfen)
- [ ] Tests: Arbeit gestern, heute vor/nach Schulschluss, morgen

## 22. Eltern-Bereich

Erreichbar über das Schloss in der Button-Leiste, geschützt mit 4-stelliger PIN. Solange alles nur auf dem iPad liegt, ist die PIN eine Hürde, kein echter Schutz; echte Sicherheit erst mit eigenem Eltern-Login über den Sync (Phase 6).

- [x] PIN festlegen und abfragen (`src/lib/elternpin.ts`, `src/screens/Eltern.tsx`)
- [x] Übersicht pro Kind: Lernzeit 14 Tage, Trefferquote pro Fach, schwierige Regeln
- [x] Fokus-Timer, Modul zurücksetzen, Profil löschen nur mit PIN
- [x] Noten (eigene Seite) und Datensicherung (speichern/wiederherstellen)
- [ ] Bereich sperrt sich nach 5 Minuten ohne Eingabe wieder
- [ ] Einstellungen: Tagesziel, Rundenlänge, Tipps an/aus, Hell/Dunkel
- [ ] Lehrplan-Abdeckung pro Fach (Abschnitt 15)
- [ ] Hinweis „Note eintragen“ und „bald neu sichern“ in der Übersicht
- [ ] Design nach Vorlage „C – Eltern-PIN“ und „C – Eltern-Bereich“

## 23. Organisation und Formatierung üben (Idee 17.12.2026, noch ausarbeiten)

Ziel: Das Kind lernt, sich selbst zu organisieren und Hefte und Texte sauber zu gestalten. Er macht die Dinge selbst, die App gibt Rückmeldung, statt nur Regeln abzufragen. Umfang und Reihenfolge werden noch gemeinsam festgelegt – vorher nichts davon umsetzen.

**Organisation**

- [ ] Lernplan selbst bauen: vor einer Klassenarbeit plant er seine Lerntage im Kalender; die App prüft, ob der Plan realistisch ist (gut verteilt, nicht alles am letzten Abend) und gibt Verbesserungstipps
- [x] Abend-Check: ab 16 Uhr vor jedem Schultag „Was brauchst du morgen?“ zum Abhaken (allgemeine Punkte, Sachen pro Fach mit eigener Packliste, „für die Arbeit gelernt“). Eigene Serie (ein verpasster Abend pro Woche erlaubt), Abzeichen „Ranzen-Profi“ (5 Abende) und „Immer bereit“ (20), Übersicht im Eltern-Bereich (`src/lib/abendcheck.ts`, `src/components/AbendCheck.tsx`, Tabelle `abendChecks`)
- [ ] Abend-Check auf dem iPad testen; offen: In den Ferien reißt die Serie (später vielleicht Ferien eintragen)
- [ ] Hausaufgaben-Planer: Aufgaben mit Fälligkeit eintragen, große Aufgaben (z. B. Referat) in kleine Schritte zerlegen, nach dringend/wichtig sortieren
- [ ] Sortier-Übungen „Was machst du zuerst?“ mit Begründung

**Formatierung und Heftführung**

- [ ] Heftseite prüfen: Heftseite fotografieren und Checkliste abhaken (Datum, Überschrift unterstrichen, Rand, Seitenzahl, sauber abgeschlossen) – passt zur Fotofunktion (Abschnitt 16)
- [ ] „Was ist hier falsch?“: Beispielseiten mit Fehlern, er tippt an, was nicht passt
- [ ] Digitale Texte formatieren: kleiner Editor in der App mit Aufgaben wie „Überschrift, Aufzählung, Fachbegriff fett“; die App prüft automatisch – Vorbereitung für Referate und Präsentationen
- [ ] Lernzettel selbst erstellen: aus Stichpunkten, Überschriften und Beispielen; die App gibt Tipps zum Aufbau
- [ ] Zurückbekommene Klassenarbeiten fotografieren: Fotos werden dem Fach und der Arbeit im Kalender zugeordnet, die Anmerkungen der Lehrkraft nach Fehlerarten kategorisiert – vor allem Form und Formatierung (Rand, Datum, Überschrift, Unterstreichen, Lesbarkeit, Abzüge für Form), daneben inhaltliche Fehler. Häufige Formfehler fließen in „Was ist hier falsch?“ und die Heftseiten-Checkliste ein; Note direkt auf der Noten-Seite eintragen. Fotos nicht auf dem iPad speichern (wie Abschnitt 16)

Vorschlag für den Start: Abend-Check und Lernplan (laufen täglich, Stundenplan und Kalender sind schon da).
