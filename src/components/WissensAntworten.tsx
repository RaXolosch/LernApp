// Die vier Antworten einer Wissensfrage (gemischt). Nach der Antwort: grün = richtig, rot = falsch gewählt.
import { useState } from 'react';
import { mischen } from '../lib/zufall';
import { Knopf } from './Knopf';

type Props = { optionen: string[]; gewaehlt: string | null; /** durch 50:50 entfernt */ weg?: number[]; onWahl: (antwort: string) => void };

export function WissensAntworten({ optionen, gewaehlt, weg = [], onWahl }: Props) {
  const [reihe] = useState(() => mischen(optionen.map((_, i) => i)));
  return (
    <div className="optionen ws-antworten">
      {reihe.map((i, n) => {
        const text = optionen[i];
        const entfernt = weg.includes(i);
        const k = gewaehlt === null ? 'nc wide' : i === 0 ? 'okb wide' : text === gewaehlt ? 'badb wide' : 'nc wide blass';
        return (
          <Knopf key={i} k={k} className={'antwort' + (entfernt ? ' ws-weg' : '')} disabled={entfernt} aria-disabled={gewaehlt !== null} onClick={() => gewaehlt === null && onWahl(text)}>
            <span className="tag antwort-marke">{'ABCD'[n]}</span>
            <span className="antwort-text">{entfernt ? '–' : text}</span>
          </Knopf>
        );
      })}
    </div>
  );
}
