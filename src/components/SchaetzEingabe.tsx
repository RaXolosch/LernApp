// Eingabe einer Schätzung: Zahl mit Einheit, „Fertig“ erst, wenn eine Zahl dasteht.
import { useState } from 'react';
import { leseSchaetzung } from '../lib/schaetzen';
import { Knopf } from './Knopf';

export function SchaetzEingabe({ einheit, onFertig }: { einheit: string; onFertig: (zahl: number) => void }) {
  const [text, setText] = useState('');
  const zahl = leseSchaetzung(text);
  return (
    <form
      className="sz-eingabe"
      onSubmit={(e) => {
        e.preventDefault();
        if (zahl !== null) onFertig(zahl);
      }}
    >
      <input className="luecke-eingabe" value={text} onChange={(e) => setText(e.target.value)} inputMode="decimal" autoComplete="off" maxLength={14} placeholder="Deine Zahl" aria-label={`Deine Schätzung in ${einheit}`} autoFocus />
      <span className="sz-einheit">{einheit}</span>
      <Knopf type="submit" k="pri" disabled={zahl === null}>
        Fertig
      </Knopf>
      {text.trim() !== '' && zahl === null && <span className="small o sz-hinweis">Bitte nur eine Zahl eingeben.</span>}
    </form>
  );
}
