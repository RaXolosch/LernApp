import { useEffect, useState } from 'react';
import { Ring } from '../components/Ring';
import { findeModul, modulFehler, nachFach } from '../lib/content';
import { db, type Profil } from '../lib/db';
import { fachStil, fachVars } from '../lib/faecher';

type Props = {
  profil: Profil;
  onModul: (id: string) => void;
  onRunde: (id: string) => void;
  onProfilWechsel: () => void;
};

type Quote = { richtig: number; gesamt: number };

function gruss(): string {
  const h = new Date().getHours();
  if (h < 5) return 'Hallo';
  if (h < 11) return 'Guten Morgen';
  if (h < 18) return 'Hallo';
  return 'Guten Abend';
}

export function Start({ profil, onModul, onRunde, onProfilWechsel }: Props) {
  const [quoten, setQuoten] = useState<Record<string, Quote>>({});
  const [zuletzt, setZuletzt] = useState<string | null>(null);

  useEffect(() => {
    db.antworten
      .where('profilId')
      .equals(profil.id)
      .toArray()
      .then((alle) => {
        const q: Record<string, Quote> = {};
        let letzte: { zeit: number; modulId: string } | null = null;
        for (const a of alle) {
          const e = (q[a.modulId] ??= { richtig: 0, gesamt: 0 });
          e.gesamt++;
          if (a.richtig) e.richtig++;
          if (!letzte || a.zeit > letzte.zeit) letzte = a;
        }
        setQuoten(q);
        setZuletzt(letzte && findeModul(letzte.modulId) ? letzte.modulId : null);
      });
  }, [profil.id]);

  const faecher = nachFach();
  const weiter = zuletzt ? findeModul(zuletzt) : undefined;

  return (
    <main className="seite">
      <header className="begruessung">
        <span className="begruessung-avatar">{profil.avatar}</span>
        <div className="begruessung-text">
          <h1>
            {gruss()}, {profil.name}!
          </h1>
          <p>{weiter ? 'Schön, dass du wieder da bist.' : 'Such dir ein Thema aus und leg los.'}</p>
        </div>
        <button type="button" className="knopf klein leise" onClick={onProfilWechsel}>
          Profil wechseln
        </button>
      </header>

      {weiter && (
        <button
          type="button"
          className="weiterlernen fach-thema"
          style={fachVars(weiter.fach)}
          onClick={() => onRunde(weiter.id)}
        >
          <span className="weiterlernen-icon">{fachStil(weiter.fach).icon}</span>
          <span className="weiterlernen-text">
            <span className="weiterlernen-label">Weiterlernen</span>
            <span className="weiterlernen-titel">{weiter.titel}</span>
            <span className="weiterlernen-fach">{weiter.fach}</span>
          </span>
          <span className="weiterlernen-play" aria-hidden="true">
            ▶
          </span>
        </button>
      )}

      {faecher.length === 0 && <p>Noch keine Module da.</p>}

      {faecher.map(([fach, liste]) => {
        const stil = fachStil(fach);
        return (
          <section key={fach} className="fach-thema" style={fachVars(fach)}>
            <h2 className="fach-titel">
              <span className="fach-icon">{stil.icon}</span> {fach}
            </h2>
            <div className="modul-raster">
              {liste.map((m) => {
                const q = quoten[m.id];
                return (
                  <button key={m.id} type="button" className="modul-karte" onClick={() => onModul(m.id)}>
                    <span className="modul-text">
                      <span className="modul-titel">{m.titel}</span>
                      <span className="modul-info">
                        {m.regeln.length} Regeln · {m.aufgaben.length} Aufgaben
                      </span>
                    </span>
                    <Ring wert={q ? q.richtig / q.gesamt : null} />
                  </button>
                );
              })}
            </div>
          </section>
        );
      })}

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
