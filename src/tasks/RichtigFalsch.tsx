import { useState } from 'react';
import { Knopf } from '../components/Knopf';
import { Icon } from '../components/Icon';
import { Notenzeile } from '../components/Notenzeile';
import type { RichtigFalschAufgabe } from '../lib/types';

type Props = { aufgabe: RichtigFalschAufgabe; onAntwort: (richtig: boolean, antwort?: string) => void };

export function RichtigFalsch({ aufgabe, onAntwort }: Props) {
  const [gewaehlt, setGewaehlt] = useState<boolean | null>(null);

  const waehlen = (wert: boolean) => {
    if (gewaehlt !== null) return;
    setGewaehlt(wert);
    onAntwort(wert === aufgabe.richtig, wert ? "richtig" : "falsch");
  };

  const klasse = (wert: boolean) => {
    if (gewaehlt === null) return 'nc wide';
    if (wert === aufgabe.richtig) return 'okb wide';
    return wert === gewaehlt ? 'badb wide' : 'nc wide blass';
  };

  return (
    <div className="aufgabe">
      <p className="anweisung">Stimmt das?</p>
      {aufgabe.noten && <Notenzeile bild={aufgabe.noten} />}
      <p className="frage">{aufgabe.aussage}</p>
      <div className="optionen zwei">
        <Knopf k={klasse(true)} className="antwort" onClick={() => waehlen(true)} aria-disabled={gewaehlt !== null}>
          <Icon name="haken" /> Richtig
        </Knopf>
        <Knopf k={klasse(false)} className="antwort" onClick={() => waehlen(false)} aria-disabled={gewaehlt !== null}>
          <Icon name="kreuz" /> Falsch
        </Knopf>
      </div>
    </div>
  );
}
