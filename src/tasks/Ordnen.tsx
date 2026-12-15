import { useMemo, useState } from 'react';
import type { OrdnenAufgabe } from '../lib/types';
import { mischenAnders } from '../lib/zufall';

type Props = { aufgabe: OrdnenAufgabe; onAntwort: (richtig: boolean, antwort?: string) => void };

const norm = (teile: string[]) => teile.map((t) => t.trim().toLowerCase()).join(' ');

export function istOrdnungRichtig(aufgabe: OrdnenAufgabe, antwort: string[]): boolean {
  const a = norm(antwort);
  return [aufgabe.teile, ...(aufgabe.alternativen ?? [])].some((r) => norm(r) === a);
}

export function Ordnen({ aufgabe, onAntwort }: Props) {
  // Indizes in aufgabe.teile; gemischt, damit gleiche Texte eindeutig bleiben
  const startPool = useMemo(() => mischenAnders(aufgabe.teile.map((_, i) => i)), [aufgabe]);
  const [pool, setPool] = useState<number[]>(startPool);
  const [antwort, setAntwort] = useState<number[]>([]);
  const [ergebnis, setErgebnis] = useState<boolean | null>(null);

  const nehmen = (i: number) => {
    if (ergebnis !== null) return;
    setPool((p) => p.filter((x) => x !== i));
    setAntwort((a) => [...a, i]);
  };
  const zuruecklegen = (i: number) => {
    if (ergebnis !== null) return;
    setAntwort((a) => a.filter((x) => x !== i));
    setPool((p) => [...p, i]);
  };

  const pruefen = () => {
    const richtig = istOrdnungRichtig(aufgabe, antwort.map((i) => aufgabe.teile[i]));
    setErgebnis(richtig);
    onAntwort(richtig, antwort.length ? antwort.map((i) => aufgabe.teile[i]).join(" ") : "(nichts gelegt)");
  };

  return (
    <div className="aufgabe">
      <p className="frage">{aufgabe.frage}</p>
      <p className="anweisung">Tippe die Teile in der richtigen Reihenfolge an. Antippen oben legt ein Teil zurück.</p>
      <div className={'ordnen-antwort' + (ergebnis === true ? ' richtig' : ergebnis === false ? ' falsch' : '')}>
        {antwort.length === 0 && <span className="ordnen-platzhalter">Hier entsteht deine Reihenfolge …</span>}
        {antwort.map((i) => (
          <button key={i} type="button" className="ordnen-teil" onClick={() => zuruecklegen(i)} disabled={ergebnis !== null}>
            {aufgabe.teile[i]}
          </button>
        ))}
      </div>
      {ergebnis === null && (
        <div className="ordnen-pool">
          {pool.map((i) => (
            <button key={i} type="button" className="ordnen-teil" onClick={() => nehmen(i)}>
              {aufgabe.teile[i]}
            </button>
          ))}
        </div>
      )}
      {ergebnis === null && (
        <button type="button" className="knopf haupt" onClick={pruefen} disabled={pool.length > 0}>
          Prüfen
        </button>
      )}
      {ergebnis === false && (
        <p className="luecke-loesung">
          Richtig wäre: <strong>{aufgabe.teile.join(' ')}</strong>
        </p>
      )}
    </div>
  );
}
