import { useEffect, useState } from 'react';
import { modulFehler, nachFach } from '../lib/content';
import { db, type Profil } from '../lib/db';

type Props = { profil: Profil; onModul: (id: string) => void; onProfilWechsel: () => void };

type Quote = { richtig: number; gesamt: number };

export function Start({ profil, onModul, onProfilWechsel }: Props) {
  const [quoten, setQuoten] = useState<Record<string, Quote>>({});

  useEffect(() => {
    db.antworten
      .where('profilId')
      .equals(profil.id)
      .toArray()
      .then((alle) => {
        const q: Record<string, Quote> = {};
        for (const a of alle) {
          const e = (q[a.modulId] ??= { richtig: 0, gesamt: 0 });
          e.gesamt++;
          if (a.richtig) e.richtig++;
        }
        setQuoten(q);
      });
  }, [profil.id]);

  const faecher = nachFach();

  return (
    <main className="seite">
      <header className="kopf">
        <h1>
          <span className="avatar">{profil.avatar}</span> Hallo {profil.name}!
        </h1>
        <button type="button" className="knopf klein" onClick={onProfilWechsel}>
          Profil wechseln
        </button>
      </header>

      {faecher.length === 0 && <p>Noch keine Module da.</p>}

      {faecher.map(([fach, liste]) => (
        <section key={fach}>
          <h2>{fach}</h2>
          <div className="modul-raster">
            {liste.map((m) => {
              const q = quoten[m.id];
              return (
                <button key={m.id} type="button" className="modul-karte" onClick={() => onModul(m.id)}>
                  <span className="modul-titel">{m.titel}</span>
                  <span className="modul-info">
                    {m.aufgaben.length} Aufgaben
                    {q ? ` · ${Math.round((q.richtig / q.gesamt) * 100)} % richtig` : ''}
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      ))}

      {import.meta.env.DEV && modulFehler.length > 0 && (
        <details className="karte warnung">
          <summary>{modulFehler.length} Fehler in Modul-Dateien</summary>
          <ul>
            {modulFehler.map((f) => <li key={f}>{f}</li>)}
          </ul>
        </details>
      )}
    </main>
  );
}
