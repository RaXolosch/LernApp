import { useMemo, useState } from 'react';
import type { KommaAufgabe } from '../lib/types';
import { bewerteLuecke, istKommaSatzRichtig, zerlegeKommaSatz } from '../lib/komma';
import { Knopf } from '../components/Knopf';

type Props = { aufgabe: KommaAufgabe; onAntwort: (richtig: boolean, antwort?: string) => void };

export function Komma({ aufgabe, onAntwort }: Props) {
  const woerter = useMemo(() => zerlegeKommaSatz(aufgabe.satz), [aufgabe.satz]);
  const [gesetzt, setGesetzt] = useState<boolean[]>(() => woerter.map(() => false));
  const [geprueft, setGeprueft] = useState(false);

  const umschalten = (i: number) => {
    if (geprueft || i === woerter.length - 1) return;
    setGesetzt((g) => g.map((v, j) => (j === i ? !v : v)));
  };

  const pruefen = () => {
    setGeprueft(true);
    onAntwort(
      istKommaSatzRichtig(woerter, gesetzt),
      woerter.map((w, i) => w.wort + (gesetzt[i] ? "," : "")).join(" "),
    );
  };

  return (
    <div className="aufgabe">
      <p className="anweisung">Tippe auf das Wort, hinter das ein Komma gehört. Nochmal tippen nimmt es wieder weg.</p>
      <div className="komma-satz">
        {woerter.map((w, i) => {
          const letztes = i === woerter.length - 1;
          const ergebnis = geprueft ? bewerteLuecke(w.nachher, gesetzt[i]) : null;
          if (letztes) {
            return (
              <span key={i} className="komma-wort letztes">
                {w.wort}
              </span>
            );
          }
          return (
            <button
              key={i}
              type="button"
              className={'komma-wort' + (gesetzt[i] && !geprueft ? ' aktiv' : '')}
              onClick={() => umschalten(i)}
              disabled={geprueft}
              aria-pressed={gesetzt[i]}
              aria-label={`${w.wort}${gesetzt[i] ? ', Komma gesetzt' : ''}`}
            >
              {w.wort}
              <KommaZeichen gesetzt={gesetzt[i]} ergebnis={ergebnis} />
            </button>
          );
        })}
      </div>
      {!geprueft && (
        <Knopf type="button" k="pri" onClick={pruefen}>
          Prüfen
        </Knopf>
      )}
      {geprueft && (
        <p className="legende">
          <span className="komma richtig">,</span> richtig <span className="komma falsch">,</span> falsch gesetzt{' '}
          <span className="komma fehlt">,</span> hat gefehlt <span className="komma frei">(,)</span> darf, muss nicht
        </p>
      )}
    </div>
  );
}

function KommaZeichen({ gesetzt, ergebnis }: { gesetzt: boolean; ergebnis: ReturnType<typeof bewerteLuecke> | null }) {
  if (ergebnis === null) {
    return gesetzt ? <span className="komma gesetzt">,</span> : <span className="komma-luecke" aria-hidden="true" />;
  }
  switch (ergebnis) {
    case 'richtig':
      return <span className="komma richtig">,</span>;
    case 'falsch':
      return <span className="komma falsch" title="falsch gesetzt">,</span>;
    case 'fehlt':
      return <span className="komma fehlt" title="hat gefehlt">,</span>;
    case 'frei':
      return <span className="komma frei" title="darf, muss nicht">(,)</span>;
    default:
      return <span className="komma-luecke leer" aria-hidden="true" />;
  }
}
