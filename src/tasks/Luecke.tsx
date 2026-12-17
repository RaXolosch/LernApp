import { useState } from 'react';
import { Notenzeile } from '../components/Notenzeile';
import type { LueckeAufgabe } from '../lib/types';
import { zahlGleich } from '../lib/vergleich';

type Props = { aufgabe: LueckeAufgabe; onAntwort: (richtig: boolean, antwort?: string) => void };

const PRONOMEN = ['ich', 'du', 'er', 'sie', 'es', 'man', 'wir', 'ihr'];

function normal(s: string): string {
  return s.trim().toLowerCase().replace(/[’`´]/g, "'").replace(/[.!?]+$/, '').replace(/\s+/g, ' ');
}

/** Richtig, wenn es eine Lösung ist – auch mit vorangestelltem Pronomen ("wir hatten gegessen") oder als gleicher Zahlenwert. */
export function istLueckeRichtig(eingabe: string, loesungen: string[]): boolean {
  const e = normal(eingabe);
  if (!e) return false;
  return loesungen.some((l) => {
    const n = normal(l);
    if (e === n) return true;
    // Zahlen: 0,5 = 0.5 = 1/2, Einheit darf fehlen
    if (zahlGleich(eingabe, l)) return true;
    const [erstes, ...rest] = e.split(' ');
    return PRONOMEN.includes(erstes) && rest.join(' ') === n;
  });
}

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
          <button type="submit" className="knopf haupt" disabled={!eingabe.trim()}>
            Prüfen
          </button>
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
