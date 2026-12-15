import { useState } from 'react';
import { Notenzeile } from '../components/Notenzeile';
import type { AuswahlAufgabe } from '../lib/types';
import { mischen } from '../lib/zufall';

type Props = { aufgabe: AuswahlAufgabe; onAntwort: (richtig: boolean, antwort?: string) => void };

export function Auswahl({ aufgabe, onAntwort }: Props) {
  const [gewaehlt, setGewaehlt] = useState<number | null>(null);
  // Reihenfolge einmal pro Aufgabe mischen – sonst steht die richtige Antwort oft an derselben Stelle
  const [reihe] = useState(() => mischen(aufgabe.optionen.map((_, i) => i)));

  const waehlen = (i: number) => {
    if (gewaehlt !== null) return;
    setGewaehlt(i);
    onAntwort(i === aufgabe.richtig, aufgabe.optionen[i]);
  };

  return (
    <div className="aufgabe">
      {aufgabe.noten && <Notenzeile bild={aufgabe.noten} />}
      <p className="frage">{aufgabe.frage}</p>
      <div className="optionen">
        {reihe.map((i) => {
          const opt = aufgabe.optionen[i];
          let klasse = 'option';
          if (gewaehlt !== null) {
            if (i === aufgabe.richtig) klasse += ' richtig';
            else if (i === gewaehlt) klasse += ' falsch';
            else klasse += ' blass';
          }
          return (
            <button key={i} type="button" className={klasse} onClick={() => waehlen(i)} disabled={gewaehlt !== null}>
              {opt}
            </button>
          );
        })}
      </div>
    </div>
  );
}
