// Tipp-System: gestufte Hilfen bei einer Aufgabe (nur in Übungsrunden, nie in der Probearbeit).
// Stufe 1 = Regel-Hinweis, Stufe 2 = halbe Lösung / erster Rechenschritt, Stufe 3 = Lösung zeigen.
// Eigene Tipps stehen im Modul (`tipps`: 1–2 Texte); sonst erzeugt die App sie aus Regel und Aufgabe.
import { zerlegeKommaSatz } from './komma.ts';
import { ergebnisText, teileText, type ErzeugteAufgabe } from './mathe/generatoren.ts';
import type { Aufgabe, Regel } from './types.ts';

export type TippStufe = 0 | 1 | 2 | 3;

/** Karteikarten bewertet man selbst – da gibt es keine Tipps. */
export function tippsMoeglich(a: Aufgabe): boolean {
  return a.typ !== 'karteikarte';
}

/** Wie viel eine Antwort zählt: ohne Hilfe 1, mit Tipp ½, mit gezeigter Lösung oder falsch 0. */
export function wertung(richtig: boolean, tipp: TippStufe): number {
  if (!richtig || tipp >= 3) return 0;
  return tipp > 0 ? 0.5 : 1;
}

function anf(t: string) {
  return `„${t}“`;
}

/** Text für Tipp-Stufe 1 oder 2 – oder null, wenn es für diese Stufe nichts Sinnvolles gibt. */
export function tippText(a: Aufgabe, regel: Regel | undefined, stufe: 1 | 2, erzeugt?: ErzeugteAufgabe): string | null {
  const eigener = a.tipps?.[stufe - 1];
  if (eigener) return eigener;
  if (stufe === 1) return regel ? `Denk an die Regel „${regel.titel}“: ${regel.merkspruch ?? regel.text}` : null;

  switch (a.typ) {
    case 'auswahl': {
      const falsche = a.optionen.map((o, i) => ({ o, i })).filter((x) => x.i !== a.richtig);
      // Bei nur zwei Antworten würde das die Lösung verraten – dann lieber das Beispiel der Regel
      if (falsche.length < 2) return regel ? `Schau dir das Beispiel an: ${regel.beispiel}` : null;
      // die Hälfte der falschen Antworten streichen (aufgerundet)
      const weg = falsche.slice(0, Math.ceil(falsche.length / 2));
      return weg.length === 1 ? `Diese Antwort ist es nicht: ${anf(weg[0].o)}.` : `Diese Antworten sind es nicht: ${weg.map((x) => anf(x.o)).join(', ')}.`;
    }
    case 'richtigfalsch':
      return regel ? `Schau dir das Beispiel an: ${regel.beispiel}` : null;
    case 'luecke': {
      const l = a.loesungen[0];
      const k = Math.max(1, Math.ceil(l.length / 3));
      return `Die Lösung beginnt mit ${anf(l.slice(0, k) + '…')} und hat ${l.length} Zeichen.`;
    }
    case 'zuordnen': {
      const [l, r] = a.paare[0];
      return `${anf(l)} gehört zu ${anf(r)}.`;
    }
    case 'ordnen':
      return `Es beginnt mit ${anf(a.teile[0])}.`;
    case 'komma': {
      const n = zerlegeKommaSatz(a.satz).filter((w) => w.nachher === 'muss').length;
      if (n === 0) return 'In diesen Satz gehört kein Komma, das unbedingt sein muss.';
      return n === 1 ? 'In diesen Satz gehört genau ein Komma.' : `In diesen Satz gehören ${n} Kommas.`;
    }
    case 'generator': {
      const schritt = erzeugt?.rechenweg[0];
      return schritt ? `Erster Schritt: ${teileText(schritt)}` : null;
    }
    case 'karteikarte':
      return null;
  }
}

/** Die Lösung als Text (Stufe 3). */
/** Kurzer Aufgabentext für Rückblicke (Ende der Runde) – ohne die Lösung zu verraten. */
export function aufgabeText(a: Aufgabe, erzeugt?: ErzeugteAufgabe): string {
  switch (a.typ) {
    case 'komma':
      return a.satz.replace(/\(,\)|,/g, '');
    case 'richtigfalsch':
      return a.aussage;
    case 'karteikarte':
      return a.vorne;
    case 'generator':
      return erzeugt ? `${erzeugt.anweisung} ${teileText(erzeugt.frage)}` : 'Rechenaufgabe';
    default:
      return a.frage;
  }
}

export function loesungText(a: Aufgabe, erzeugt?: ErzeugteAufgabe): string {
  switch (a.typ) {
    case 'komma':
      return a.satz.replace(/\(,\)/g, '');
    case 'auswahl':
      return a.optionen[a.richtig];
    case 'richtigfalsch':
      return a.richtig ? 'Die Aussage ist richtig.' : 'Die Aussage ist falsch.';
    case 'luecke':
      return a.loesungen[0];
    case 'zuordnen':
      return a.paare.map(([l, r]) => `${l} → ${r}`).join('\n');
    case 'ordnen':
      return a.teile.join(' ');
    case 'karteikarte':
      return a.hinten;
    case 'generator':
      return erzeugt ? `${ergebnisText(erzeugt)}\n\nRechenweg:\n${erzeugt.rechenweg.map(teileText).join('\n')}` : '';
  }
}

// ---------- Wartezeit ----------
// Erst selbst nachdenken: Der erste Tipp kommt nach `warte` Sekunden, jede weitere Stufe nach der Hälfte davon.

export const TIPP_WARTEN_AUSWAHL = [0, 10, 20, 30];
export const TIPP_WARTEN_STANDARD = 20;

/** Sekunden, bis die nächste Stufe angetippt werden kann (0 = jetzt). `seit` = Beginn der Aufgabe bzw. letzter Tipp. */
export function tippBereitIn(seit: number, stufe: TippStufe, jetzt: number, warte: number): number {
  const noetig = stufe === 0 ? warte : Math.ceil(warte / 2);
  return Math.max(0, Math.ceil((seit + noetig * 1000 - jetzt) / 1000));
}

const WARTEN_KEY = 'lernapp.tippWarten';

/** Eingestellte Wartezeit in Sekunden (pro Gerät, im Eltern-Bereich). */
export function tippWarten(): number {
  const v = typeof localStorage === 'undefined' ? null : localStorage.getItem(WARTEN_KEY);
  const n = v === null ? NaN : Number(v);
  return TIPP_WARTEN_AUSWAHL.includes(n) ? n : TIPP_WARTEN_STANDARD;
}

export function setzeTippWarten(n: number) {
  localStorage.setItem(WARTEN_KEY, String(n));
}
