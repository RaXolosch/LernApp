import { useState } from 'react';
import { db, type Profil } from '../lib/db';
import type { Aufgabe, Modul } from '../lib/types';
import { AufgabeView } from '../tasks/AufgabeView';

const RUNDEN_LAENGE = 10;

function mischen<T>(liste: T[]): T[] {
  const a = [...liste];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

type Props = { modul: Modul; profil: Profil; onEnde: () => void; onMerkzettel: () => void };

export function Runde({ modul, profil, onEnde, onMerkzettel }: Props) {
  const [aufgaben, setAufgaben] = useState<Aufgabe[]>(() => mischen(modul.aufgaben).slice(0, RUNDEN_LAENGE));
  const [index, setIndex] = useState(0);
  const [ergebnis, setErgebnis] = useState<boolean | null>(null);
  const [richtigZahl, setRichtigZahl] = useState(0);
  const [fertig, setFertig] = useState(false);
  const [runde, setRunde] = useState(0);

  const aufgabe = aufgaben[index];
  const regel = aufgabe && modul.regeln.find((r) => r.id === aufgabe.regel);

  const beantwortet = (richtig: boolean) => {
    setErgebnis(richtig);
    if (richtig) setRichtigZahl((z) => z + 1);
    void db.antworten.add({
      profilId: profil.id,
      modulId: modul.id,
      aufgabeId: aufgabe.id,
      regelId: aufgabe.regel,
      richtig,
      zeit: Date.now(),
    });
  };

  const weiter = () => {
    if (index + 1 >= aufgaben.length) setFertig(true);
    else {
      setIndex(index + 1);
      setErgebnis(null);
    }
  };

  const nochmal = () => {
    setAufgaben(mischen(modul.aufgaben).slice(0, RUNDEN_LAENGE));
    setIndex(0);
    setErgebnis(null);
    setRichtigZahl(0);
    setFertig(false);
    setRunde((r) => r + 1);
  };

  if (fertig) {
    const alles = richtigZahl === aufgaben.length;
    return (
      <main className="seite schmal mitte">
        <p className="gross-emoji">{alles ? '🏆' : richtigZahl >= aufgaben.length / 2 ? '👍' : '💪'}</p>
        <h1>
          {richtigZahl} von {aufgaben.length} richtig
        </h1>
        <p>{alles ? 'Fehlerfrei – stark!' : 'Gut gemacht! Übung macht den Meister.'}</p>
        <div className="knopf-reihe">
          <button type="button" className="knopf haupt gross" onClick={nochmal}>
            Noch eine Runde
          </button>
          <button type="button" className="knopf gross" onClick={onEnde}>
            Fertig
          </button>
        </div>
      </main>
    );
  }

  return (
    <main className="seite">
      <header className="kopf">
        <button type="button" className="knopf klein" onClick={onEnde}>
          ✕ Beenden
        </button>
        <div className="fortschritt" aria-label={`Aufgabe ${index + 1} von ${aufgaben.length}`}>
          <div className="fortschritt-balken" style={{ width: `${(index / aufgaben.length) * 100}%` }} />
        </div>
        <span className="zaehler">
          {index + 1}/{aufgaben.length}
        </span>
      </header>

      <AufgabeView key={`${runde}-${index}`} aufgabe={aufgabe} onAntwort={beantwortet} />

      {ergebnis !== null && (
        <section className={'feedback ' + (ergebnis ? 'gut' : 'schlecht')} aria-live="polite">
          <p className="feedback-titel">{ergebnis ? '✓ Richtig!' : '✗ Leider nicht'}</p>
          <p>{aufgabe.erklaerung}</p>
          {!ergebnis && regel?.merkspruch && <p className="merkspruch">💡 {regel.merkspruch}</p>}
          <div className="knopf-reihe">
            {!ergebnis && (
              <button type="button" className="knopf" onClick={onMerkzettel}>
                📄 Merkzettel
              </button>
            )}
            <button type="button" className="knopf haupt gross" onClick={weiter} autoFocus>
              {index + 1 >= aufgaben.length ? 'Ergebnis' : 'Weiter →'}
            </button>
          </div>
        </section>
      )}
    </main>
  );
}
