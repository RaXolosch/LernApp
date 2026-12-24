import { useRef, useState } from 'react';
import { Icon } from '../components/Icon';
import { gleich, leseAntwort, zahlText } from '../lib/mathe/bruch';
import { erzeuge, ergebnisTeil, ergebnisText, type ErzeugteAufgabe, type Stufe, type Teil } from '../lib/mathe/generatoren';
import type { GeneratorAufgabe } from '../lib/types';
import { Knopf } from '../components/Knopf';
import { Stellenwerttafel } from './Stellenwerttafel';

type Props = { aufgabe: GeneratorAufgabe; stufe?: Stufe; vorgabe?: ErzeugteAufgabe; onAntwort: (richtig: boolean, antwort?: string, mitHilfe?: boolean) => void };

/** Zeigt Text und Brüche (Zähler über Nenner). */
export function Term({ teile }: { teile: Teil[] }) {
  return (
    <>
      {teile.map((t, i) =>
        typeof t === 'string' ? (
          <span key={i}>{t}</span>
        ) : (
          <span key={i} className="bruch-mit-vz">
            {t.z < 0 && '−'}
            <span className="bruch" role="math" aria-label={`${Math.abs(t.z)} von ${t.n}`}>
              <span className="bruch-z">{Math.abs(t.z)}</span>
              <span className="bruch-n">{t.n}</span>
            </span>
          </span>
        ),
      )}
    </>
  );
}

const PLATZHALTER = { bruch: 'z. B. 3/4', zahl: 'z. B. −12 oder 12,5', x: 'z. B. 7' };
const TASTEN = ['−', '/', ','];

export function Generator({ aufgabe, stufe: stufeStart = 1, vorgabe, onAntwort }: Props) {
  // Stufe beim Erzeugen festhalten – sie ändert sich nach der Antwort schon für die nächste Aufgabe
  const [stufe] = useState(stufeStart);
  const [g] = useState(() => vorgabe ?? erzeuge(aufgabe, stufe));
  const [eingabe, setEingabe] = useState('');
  const [ergebnis, setErgebnis] = useState<{ richtig: boolean; ungekuerzt: boolean } | null>(null);
  const [warnung, setWarnung] = useState('');
  const [wegOffen, setWegOffen] = useState(false);
  const feld = useRef<HTMLInputElement>(null);

  const pruefen = () => {
    if (ergebnis || !eingabe.trim()) return;
    const gelesen = leseAntwort(eingabe);
    if (!gelesen) {
      setWarnung(g.gross ? 'Das ist keine Zahl. Schreib z. B. 4500 oder 4 500.' : 'Das ist keine Zahl. Schreib z. B. 3/4, −5 oder 2,5.');
      return;
    }
    const richtig = gleich(gelesen.wert, g.ergebnis);
    setWarnung('');
    setErgebnis({ richtig, ungekuerzt: richtig && !gelesen.gekuerzt });
    setWegOffen(!richtig);
    onAntwort(richtig, eingabe.trim());
  };

  const taste = (zeichen: string) => {
    setEingabe((e) => e + zeichen);
    feld.current?.focus();
  };

  return (
    <div className="aufgabe generator">
      <p className="anweisung">
        {g.anweisung}
        <span className="stufe" title="Schwierigkeit – steigt, wenn es gut läuft" aria-label={`Stufe ${stufe} von 3`}>
          {[1, 2, 3].map((n) => (
            <span key={n} className={n <= stufe ? 'an' : ''} />
          ))}
        </span>
      </p>
      {!g.tafel && (
        <p className="rechnung">
          <Term teile={g.frage} />
        </p>
      )}
      {g.tafel ? (
        <Stellenwerttafel
          {...g.tafel}
          onAntwort={(richtig, antwort, mitHilfe) => {
            setErgebnis({ richtig, ungekuerzt: false });
            setWegOffen(!richtig);
            onAntwort(richtig, antwort, mitHilfe);
          }}
        />
      ) : (
      <form
        className="luecke-form"
        onSubmit={(e) => {
          e.preventDefault();
          pruefen();
        }}
      >
        <input
          ref={feld}
          className={'luecke-eingabe' + (ergebnis ? (ergebnis.richtig ? ' richtig' : ' falsch') : '')}
          value={eingabe}
          onChange={(e) => {
            setEingabe(e.target.value);
            setWarnung('');
          }}
          disabled={!!ergebnis}
          autoFocus
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="none"
          spellCheck={false}
          inputMode={g.gross ? 'numeric' : 'text'}
          enterKeyHint="done"
          placeholder={g.gross ? 'Ergebnis' : PLATZHALTER[g.eingabe]}
          aria-label="Ergebnis"
        />
        {!ergebnis && (
          <Knopf type="submit" k="pri" disabled={!eingabe.trim()}>
            Prüfen
          </Knopf>
        )}
      </form>
      )}
      {!ergebnis && !g.gross && (
        <div className="rechen-tasten" aria-label="Sonderzeichen">
          {TASTEN.map((t) => (
            <Knopf key={t} type="button" className="rechen-taste" onClick={() => taste(t === '−' ? '-' : t)}>
              {t}
            </Knopf>
          ))}
        </div>
      )}
      {warnung && <p className="generator-warnung">{warnung}</p>}

      {ergebnis?.ungekuerzt && (
        <p className="generator-gekuerzt">
          Stimmt! Noch schöner gekürzt: <strong>{zahlText(g.ergebnis, true)}</strong>
        </p>
      )}
      {ergebnis && !ergebnis.richtig && (
        <p className="luecke-loesung">
          Richtig wäre:{' '}
          <strong>{g.eingabe === 'bruch' ? <Term teile={[ergebnisTeil(g.ergebnis)]} /> : ergebnisText(g)}</strong>
        </p>
      )}
      {ergebnis && (
        <div className="rechenweg">
          {!wegOffen ? (
            <Knopf type="button" onClick={() => setWegOffen(true)}>
              <Icon name="auge" className="c-icon-akzent" /> Rechenweg ansehen
            </Knopf>
          ) : (
            <>
              <p className="c-label">So rechnest du</p>
              <ol>
                {g.rechenweg.map((zeile, i) => (
                  <li key={i}>
                    <Term teile={zeile} />
                  </li>
                ))}
              </ol>
            </>
          )}
        </div>
      )}
    </div>
  );
}
