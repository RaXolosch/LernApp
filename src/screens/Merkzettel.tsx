import { markdownZuText, VorleseKnopf } from '../components/Vorlesen';
import { fachStil, fachVars } from '../lib/faecher';
import { Markdown } from '../lib/markdown';
import type { Modul } from '../lib/types';

type Props = { modul: Modul; onZurueck: () => void };

export function Merkzettel({ modul, onZurueck }: Props) {
  return (
    <main className="seite fach-thema" style={fachVars(modul.fach)}>
      <header className="kopf">
        <button type="button" className="knopf klein leise" onClick={onZurueck}>
          ← Zurück
        </button>
      </header>
      <section className="modul-hero">
        <span className="modul-hero-icon">📄</span>
        <div>
          <span className="modul-hero-fach">
            Merkzettel · {fachStil(modul.fach).icon} {modul.fach}
          </span>
          <h1>{modul.titel}</h1>
        </div>
      </section>
      <div className="knopf-reihe">
        <VorleseKnopf text={markdownZuText(modul.merkzettel)} />
      </div>
      <article className="karte merkzettel">
        <Markdown text={modul.merkzettel} />
      </article>
    </main>
  );
}
