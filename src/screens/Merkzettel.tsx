import { Markdown } from '../lib/markdown';
import type { Modul } from '../lib/types';

type Props = { modul: Modul; onZurueck: () => void };

export function Merkzettel({ modul, onZurueck }: Props) {
  return (
    <main className="seite">
      <header className="kopf">
        <button type="button" className="knopf klein" onClick={onZurueck}>
          ← Zurück
        </button>
        <span className="fach-label">Merkzettel</span>
      </header>
      <h1>{modul.titel}</h1>
      <article className="karte">
        <Markdown text={modul.merkzettel} />
      </article>
    </main>
  );
}
