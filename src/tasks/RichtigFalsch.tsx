import { useState } from 'react';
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
    if (gewaehlt === null) return 'option';
    if (wert === aufgabe.richtig) return 'option richtig';
    return wert === gewaehlt ? 'option falsch' : 'option blass';
  };

  return (
    <div className="aufgabe">
      <p className="anweisung">Stimmt das?</p>
      {aufgabe.noten && <Notenzeile bild={aufgabe.noten} />}
      <p className="frage">{aufgabe.aussage}</p>
      <div className="optionen zwei">
        <button type="button" className={klasse(true)} onClick={() => waehlen(true)} disabled={gewaehlt !== null}>
          <Icon name="haken" /> Richtig
        </button>
        <button type="button" className={klasse(false)} onClick={() => waehlen(false)} disabled={gewaehlt !== null}>
          <Icon name="kreuz" /> Falsch
        </button>
      </div>
    </div>
  );
}
