// Macht aus einer Aufgabe einen Eintrag für das Übungsblatt zum Ausdrucken.
import { erzeuge, ergebnisText, teileText } from './mathe/generatoren';
import type { Notenbild } from './noten';
import type { Aufgabe } from './types';
import { mischenAnders } from './zufall';

export type BlattEintrag = {
  anweisung: string;
  text: string;
  /** Kästchen zum Ankreuzen */
  ankreuzen?: string[];
  /** Zuordnen: links nummeriert, rechts mit Buchstaben */
  links?: string[];
  rechts?: string[];
  /** Ordnen: gemischte Teile */
  teile?: string[];
  /** Musik: Notensystem über der Aufgabe */
  noten?: Notenbild;
  /** Anzahl Schreiblinien */
  linien: number;
  loesung: string;
};

export const BUCHSTABEN = 'abcdefghij';

export function blattEintrag(a: Aufgabe): BlattEintrag {
  const e = blattOhneNoten(a);
  return a.noten ? { ...e, noten: a.noten } : e;
}

function blattOhneNoten(a: Aufgabe): BlattEintrag {
  switch (a.typ) {
    case 'komma':
      return {
        anweisung: 'Setze die fehlenden Kommas.',
        text: a.satz.replace(/\(,\)/g, '').replace(/,/g, ''),
        linien: 0,
        loesung: a.satz,
      };
    case 'auswahl':
      return { anweisung: 'Kreuze die richtige Antwort an.', text: a.frage, ankreuzen: a.optionen, linien: 0, loesung: a.optionen[a.richtig] };
    case 'richtigfalsch':
      return {
        anweisung: 'Richtig oder falsch? Kreuze an.',
        text: a.aussage,
        ankreuzen: ['richtig', 'falsch'],
        linien: 0,
        loesung: a.richtig ? 'richtig' : 'falsch',
      };
    case 'luecke':
      return { anweisung: 'Schreib die Antwort auf.', text: a.frage, linien: 1, loesung: a.loesungen[0] };
    case 'zuordnen': {
      const rechts = mischenAnders(a.paare.map((p) => p[1]));
      return {
        anweisung: 'Verbinde, was zusammengehört (z. B. 1 – c).',
        text: a.frage,
        links: a.paare.map((p) => p[0]),
        rechts,
        linien: 1,
        loesung: a.paare.map((p, i) => `${i + 1} – ${BUCHSTABEN[rechts.indexOf(p[1])]}`).join(', '),
      };
    }
    case 'ordnen':
      return {
        anweisung: 'Bring die Teile in die richtige Reihenfolge.',
        text: a.frage,
        teile: mischenAnders(a.teile),
        linien: 1,
        loesung: a.teile.join(' '),
      };
    case 'karteikarte':
      return { anweisung: 'Schreib die Antwort auf.', text: a.vorne, linien: 1, loesung: a.hinten };
    case 'generator': {
      const g = erzeuge(a, 2);
      return { anweisung: g.anweisung, text: teileText(g.frage), linien: 2, loesung: ergebnisText(g) };
    }
  }
}
