import { useState } from 'react';
import { Knopf } from '../components/Knopf';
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
        {reihe.map((i, n) => {
          const opt = aufgabe.optionen[i];
          let k = 'nc wide';
          if (gewaehlt !== null) {
            if (i === aufgabe.richtig) k = 'okb wide';
            else if (i === gewaehlt) k = 'badb wide';
            else k += ' blass';
          }
          return (
            <Knopf key={i} k={k} className="antwort" onClick={() => waehlen(i)} aria-disabled={gewaehlt !== null}>
              <span className="tag antwort-marke">{'ABCD'[n]}</span>
              <span className="antwort-text">{opt}</span>
            </Knopf>
          );
        })}
      </div>
    </div>
  );
}
