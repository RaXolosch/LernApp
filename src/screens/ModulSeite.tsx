import type { Modul } from '../lib/types';

type Props = { modul: Modul; onRunde: () => void; onMerkzettel: () => void; onZurueck: () => void };

export function ModulSeite({ modul, onRunde, onMerkzettel, onZurueck }: Props) {
  return (
    <main className="seite">
      <header className="kopf">
        <button type="button" className="knopf klein" onClick={onZurueck}>
          ← Zurück
        </button>
        <span className="fach-label">{modul.fach}</span>
      </header>
      <h1>{modul.titel}</h1>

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
