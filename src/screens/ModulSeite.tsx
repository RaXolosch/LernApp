import { fachStil, fachVars } from '../lib/faecher';
import type { Modul } from '../lib/types';

type Props = { modul: Modul; onRunde: () => void; onMerkzettel: () => void; onZurueck: () => void };

export function ModulSeite({ modul, onRunde, onMerkzettel, onZurueck }: Props) {
  return (
    <main className="seite fach-thema" style={fachVars(modul.fach)}>
      <header className="kopf">
        <button type="button" className="knopf klein leise" onClick={onZurueck}>
          ← Zurück
        </button>
      </header>

      <section className="modul-hero">
        <span className="modul-hero-icon">{fachStil(modul.fach).icon}</span>
        <div>
          <span className="modul-hero-fach">{modul.fach}</span>
          <h1>{modul.titel}</h1>
        </div>
      </section>

      <div className="knopf-reihe">
        <button type="button" className="knopf haupt gross" onClick={onRunde}>
          ▶ Runde starten
        </button>
        <button type="button" className="knopf gross" onClick={onMerkzettel}>
          📄 Merkzettel
        </button>
      </div>

      <h2>Regeln</h2>
      <div className="regel-liste">
        {modul.regeln.map((r) => (
          <article key={r.id} className="karte regel">
            <h3>{r.titel}</h3>
            <p>{r.text}</p>
            <p className="beispiel">{r.beispiel}</p>
            {r.merkspruch && <p className="merkspruch">💡 {r.merkspruch}</p>}
          </article>
        ))}
      </div>
    </main>
  );
}
