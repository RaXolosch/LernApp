import { useState } from 'react';
import { Notenzeile } from '../components/Notenzeile';
import type { LueckeAufgabe } from '../lib/types';
import { istLueckeRichtig } from '../lib/pruefen';
import { Knopf } from '../components/Knopf';

type Props = { aufgabe: LueckeAufgabe; onAntwort: (richtig: boolean, antwort?: string) => void };

export function Luecke({ aufgabe, onAntwort }: Props) {
  const [eingabe, setEingabe] = useState('');
  const [ergebnis, setErgebnis] = useState<boolean | null>(null);

  const pruefen = () => {
    if (ergebnis !== null || !eingabe.trim()) return;
    const richtig = istLueckeRichtig(eingabe, aufgabe.loesungen);
    setErgebnis(richtig);
    onAntwort(richtig, eingabe.trim());
  };

  return (
    <div className="aufgabe">
      {aufgabe.noten && <Notenzeile bild={aufgabe.noten} />}
      <p className="frage">{aufgabe.frage}</p>
      <form
        className="luecke-form"
        onSubmit={(e) => {
          e.preventDefault();
          pruefen();
        }}
      >
        <input
          className={'luecke-eingabe' + (ergebnis === true ? ' richtig' : ergebnis === false ? ' falsch' : '')}
          value={eingabe}
          onChange={(e) => setEingabe(e.target.value)}
          disabled={ergebnis !== null}
          autoFocus
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="none"
          spellCheck={false}
          enterKeyHint="done"
          placeholder="Antwort eintippen"
          aria-label="Antwort"
        />
        {ergebnis === null && (
          <Knopf type="submit" k="pri" disabled={!eingabe.trim()}>
            Prüfen
          </Knopf>
        )}
      </form>
      {ergebnis === false && (
        <p className="luecke-loesung">
          Richtig wäre: <strong>{aufgabe.loesungen[0]}</strong>
        </p>
      )}
    </div>
  );
}
