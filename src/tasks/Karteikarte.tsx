import { useState } from 'react';
import { Icon } from '../components/Icon';
import { VorleseKnopf } from '../components/Vorlesen';
import type { KarteikarteAufgabe } from '../lib/types';
import { Knopf } from '../components/Knopf';

type Props = { aufgabe: KarteikarteAufgabe; onAntwort: (richtig: boolean, antwort?: string) => void };

export function Karteikarte({ aufgabe, onAntwort }: Props) {
  const [umgedreht, setUmgedreht] = useState(false);
  const [bewertet, setBewertet] = useState<boolean | null>(null);

  const bewerten = (gewusst: boolean) => {
    if (bewertet !== null) return;
    setBewertet(gewusst);
    onAntwort(gewusst);
  };

  return (
    <div className="aufgabe">
      <p className="anweisung">Überleg dir die Antwort, dann dreh die Karte um und sei ehrlich zu dir.</p>
      <div className={'karteikarte' + (umgedreht ? ' umgedreht' : '')}>
        <div className="karteikarte-vorne">
          <span>{aufgabe.vorne}</span>
          <VorleseKnopf text={aufgabe.vorne} sprache={aufgabe.sprache} klein />
        </div>
        {umgedreht && <div className="karteikarte-hinten">{aufgabe.hinten}</div>}
      </div>
      {!umgedreht && (
        <Knopf type="button" k="pri" className="c-fuss-haupt karteikarte-dreh" onClick={() => setUmgedreht(true)}>
          <Icon name="nochmal" /> Umdrehen
        </Knopf>
      )}
      {umgedreht && (
        <div className="optionen zwei">
          <button
            type="button"
            className={'option' + (bewertet === true ? ' richtig' : bewertet === false ? ' blass' : '')}
            onClick={() => bewerten(true)}
            disabled={bewertet !== null}
          >
            <Icon name="haken" /> Gewusst
          </button>
          <button
            type="button"
            className={'option' + (bewertet === false ? ' falsch' : bewertet === true ? ' blass' : '')}
            onClick={() => bewerten(false)}
            disabled={bewertet !== null}
          >
            <Icon name="kreuz" /> Nicht gewusst
          </button>
        </div>
      )}
    </div>
  );
}
