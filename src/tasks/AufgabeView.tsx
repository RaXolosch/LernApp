// Wählt die passende Komponente für den Aufgabentyp.
// Neuer Aufgabentyp = neue Komponente hier + Eintrag in lib/types.ts und lib/validate.ts.
import type { ErzeugteAufgabe, Stufe } from '../lib/mathe/generatoren';
import type { Aufgabe } from '../lib/types';
import { Auswahl } from './Auswahl';
import { Generator } from './Generator';
import { Karteikarte } from './Karteikarte';
import { Komma } from './Komma';
import { Luecke } from './Luecke';
import { Ordnen } from './Ordnen';
import { RichtigFalsch } from './RichtigFalsch';
import { Zuordnen } from './Zuordnen';

/** stufe: Schwierigkeit für Generator-Aufgaben (1–3); vorgabe: schon gezogene Zahlen (Probearbeit) */
type Props = { aufgabe: Aufgabe; stufe?: Stufe; vorgabe?: ErzeugteAufgabe; onAntwort: (richtig: boolean, antwort?: string, mitHilfe?: boolean) => void };

export function AufgabeView({ aufgabe, stufe, vorgabe, onAntwort }: Props) {
  switch (aufgabe.typ) {
    case 'komma':
      return <Komma aufgabe={aufgabe} onAntwort={onAntwort} />;
    case 'auswahl':
      return <Auswahl aufgabe={aufgabe} onAntwort={onAntwort} />;
    case 'richtigfalsch':
      return <RichtigFalsch aufgabe={aufgabe} onAntwort={onAntwort} />;
    case 'luecke':
      return <Luecke aufgabe={aufgabe} onAntwort={onAntwort} />;
    case 'zuordnen':
      return <Zuordnen aufgabe={aufgabe} onAntwort={onAntwort} />;
    case 'ordnen':
      return <Ordnen aufgabe={aufgabe} onAntwort={onAntwort} />;
    case 'karteikarte':
      return <Karteikarte aufgabe={aufgabe} onAntwort={onAntwort} />;
    case 'generator':
      return <Generator aufgabe={aufgabe} stufe={stufe} vorgabe={vorgabe} onAntwort={onAntwort} />;
  }
}
