// Wählt die passende Komponente für den Aufgabentyp.
// Neuer Aufgabentyp = neue Komponente hier + Eintrag in lib/types.ts und lib/validate.ts.
import type { Aufgabe } from '../lib/types';
import { Auswahl } from './Auswahl';
import { Komma } from './Komma';
import { Luecke } from './Luecke';
import { RichtigFalsch } from './RichtigFalsch';

type Props = { aufgabe: Aufgabe; onAntwort: (richtig: boolean) => void };

export function AufgabeView({ aufgabe, onAntwort }: Props) {
  switch (aufgabe.typ) {
    case 'komma':
      return <Komma aufgabe={aufgabe} onAntwort={onAntwort} />;
    case 'auswahl':
      return <Auswahl aufgabe={aufgabe} onAntwort={onAntwort} />;
    case 'richtigfalsch':
      return <RichtigFalsch aufgabe={aufgabe} onAntwort={onAntwort} />;
    case 'luecke':
      return <Luecke aufgabe={aufgabe} onAntwort={onAntwort} />;
  }
}
