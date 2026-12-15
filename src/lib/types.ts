// Datenformat der Module (src/content/<fach>/<thema>.json). Siehe PLAN.md → „Modul-Format“.

export type Regel = {
  id: string;
  titel: string;
  text: string;
  beispiel: string;
  merkspruch?: string;
  anders?: string;
};

type AufgabeBasis = {
  id: string;
  regel: string;
  erklaerung: string;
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

export type Aufgabe = KommaAufgabe | AuswahlAufgabe | RichtigFalschAufgabe | LueckeAufgabe;
export type AufgabenTyp = Aufgabe['typ'];

export type Modul = {
  id: string;
  fach: string;
  titel: string;
  klasse: number;
  merkzettel: string;
  regeln: Regel[];
  aufgaben: Aufgabe[];
};
