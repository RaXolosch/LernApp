// Datenformat der Module (src/content/<fach>/<thema>.json). Siehe PLAN.md → „Modul-Format“.
import type { KursBildName } from './kursbilder.ts';
import type { GeneratorArt } from './mathe/generatoren.ts';
import type { Notenbild } from './noten.ts';

/** Entdecker-Karte einer Lektion (Kurse wie „USA“): eine Sache pro Karte. */
export type LernKarte = {
  titel: string;
  text: string;
  /** Der eine Satz zum Merken */
  merke?: string;
  /** Bild aus src/components/KursBild.tsx */
  bild?: KursBildName;
  /** Nur auf Karten-Bildern: Städte als Stern, [Name, Längengrad, Breitengrad] (Westen negativ) */
  orte?: [string, number, number][];
};

export type Regel = {
  id: string;
  titel: string;
  text: string;
  beispiel: string;
  merkspruch?: string;
  anders?: string;
  /** Kurs: erst diese Karten ansehen, dann die Fragen dieser Regel (= eine Lektion) */
  karten?: LernKarte[];
};

type AufgabeBasis = {
  id: string;
  regel: string;
  /** Pflicht – außer bei Karteikarten und Generatoren (die zeigen ihren Rechenweg). */
  erklaerung?: string;
  /** Eigene Tipps (1–2): Stufe 1 = Hinweis, Stufe 2 = halbe Lösung. Fehlt er, erzeugt die App einen. */
  tipps?: string[];
  /** Kurs: Nummer der Karte (ab 0), die bei einem Fehler noch einmal gezeigt wird */
  karte?: number;
  /** Musik: Notensystem mit Noten, wird über der Frage gezeichnet (auswahl, richtigfalsch, luecke) */
  noten?: Notenbild;
};

/** Satz mit Kommas an den richtigen Stellen; "(,)" = erlaubt, aber nicht nötig. */
export type KommaAufgabe = AufgabeBasis & { typ: 'komma'; satz: string };

/** 2–4 Optionen, `richtig` ist der Index (ab 0). */
export type AuswahlAufgabe = AufgabeBasis & {
  typ: 'auswahl';
  frage: string;
  optionen: string[];
  richtig: number;
};

export type RichtigFalschAufgabe = AufgabeBasis & {
  typ: 'richtigfalsch';
  aussage: string;
  richtig: boolean;
};

/** Antwort eintippen. `loesungen`: alle richtigen Schreibweisen (Groß/klein egal). */
export type LueckeAufgabe = AufgabeBasis & {
  typ: 'luecke';
  frage: string;
  loesungen: string[];
};

/** Paare verbinden: [links, rechts]. Die rechte Seite wird gemischt. */
export type ZuordnenAufgabe = AufgabeBasis & {
  typ: 'zuordnen';
  frage: string;
  paare: [string, string][];
};

/** Teile in die richtige Reihenfolge bringen. `teile` = richtige Reihenfolge. */
export type OrdnenAufgabe = AufgabeBasis & {
  typ: 'ordnen';
  frage: string;
  teile: string[];
  /** weitere richtige Reihenfolgen (gleiche Teile, Groß/klein egal) */
  alternativen?: string[][];
};

/** Vorderseite, umdrehen, selbst bewerten. `sprache` (z. B. "en-GB") fürs Vorlesen der Vorderseite. */
export type KarteikarteAufgabe = AufgabeBasis & {
  typ: 'karteikarte';
  vorne: string;
  hinten: string;
  sprache?: string;
};

/** Die App erzeugt die Aufgabe selbst mit Zufallszahlen. `nenner`: Bereich für Brüche, z. B. [2, 12]. */
export type GeneratorAufgabe = AufgabeBasis & {
  typ: 'generator';
  art: GeneratorArt;
  nenner?: [number, number];
};

export type Aufgabe =
  | KommaAufgabe
  | AuswahlAufgabe
  | RichtigFalschAufgabe
  | LueckeAufgabe
  | ZuordnenAufgabe
  | OrdnenAufgabe
  | KarteikarteAufgabe
  | GeneratorAufgabe;
export type AufgabenTyp = Aufgabe['typ'];

export type Modul = {
  id: string;
  fach: string;
  titel: string;
  klasse: number;
  merkzettel: string;
  regeln: Regel[];
  aufgaben: Aufgabe[];
  /** Wissens-Check über alle Regeln: so viele Fragen, Auswertung pro Bereich mit Sternen */
  check?: number;
  /** Kapitel eines Kurses (src/kurse/<fach>.json): Aufgaben kommen erst dran, wenn ihre Lektion geschafft ist */
  kapitel?: number;
  /** Nur eigene Module eines Profils (eingelesen, z. B. aus einem Lernzettel-Foto erstellt) */
  eigen?: boolean;
};

/** Ein Thema auf dem Spickzettel – kurze Stichpunkte, keine langen Texte. */
export interface SpickThema {
  titel: string;
  regel: string;
  beispiel: string;
  /** typische Falle */
  falle: string;
  /** Regel-ids aus den Modulen der Arbeit – daraus werden die Fehler gezählt */
  regeln: string[];
  /** Nur bei Arbeiten aus dem Kalender: Merkspruch der Regel */
  merkspruch?: string;
}

/** Eine Klassenarbeit: material/klassenarbeiten/<name>.json */
export interface Klassenarbeit {
  id: string;
  fach: string;
  titel: string;
  /** JJJJ-MM-TT */
  datum: string;
  module: string[];
  themen: SpickThema[];
  /** true = im Kalender der App eingetragen (sonst aus material/klassenarbeiten/) */
  eigen?: boolean;
  /** Note nach der Arbeit (nur Kalender-Arbeiten) */
  note?: number;
}
