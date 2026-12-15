import { useEffect, useState } from 'react';
import { Konfetti, Sterne } from '../components/Feier';
import { Pause } from '../components/Pause';
import { VorleseKnopf } from '../components/Vorlesen';
import { kartenFuerModul, speichereAntwort, type Karte, type Profil } from '../lib/db';
import { fachVars } from '../lib/faecher';
import { fokusAktivitaet, fokusLesen, gelernteMinuten, istPauseFaellig, pauseGemacht } from '../lib/fokus';
import { naechsterZustand, waehleAufgaben, waehleFehlerheft } from '../lib/lernkartei';
import { stufeAusFach } from '../lib/mathe/generatoren';
import type { Aufgabe, Modul } from '../lib/types';
import { AufgabeView } from '../tasks/AufgabeView';

const RUNDEN_LAENGE = 10;

/** Generator-Aufgaben gehen nie aus: Eine zu kurze Runde wird mit frisch erzeugten aufgefüllt. */
function auffuellen(auswahl: Aufgabe[], alle: Aufgabe[]): Aufgabe[] {
  const generatoren = alle.filter((a) => a.typ === 'generator');
  const voll = [...auswahl];
  while (generatoren.length > 0 && voll.length < RUNDEN_LAENGE) {
    voll.push(generatoren[Math.floor(Math.random() * generatoren.length)]);
  }
  return voll;
}

function sterneFuer(richtig: number, gesamt: number): number {
  if (richtig === gesamt) return 3;
  if (richtig / gesamt >= 0.7) return 2;
  return richtig > 0 ? 1 : 0;
}

const LOB = ['Super!', 'Richtig!', 'Genau!', 'Stark!', 'Klasse!', 'Volltreffer!'];

export type RundenArt = 'normal' | 'fehlerheft';

type Props = { modul: Modul; profil: Profil; art?: RundenArt; onEnde: () => void; onMerkzettel: () => void };

export function Runde({ modul, profil, art = 'normal', onEnde, onMerkzettel }: Props) {
  const [aufgaben, setAufgaben] = useState<Aufgabe[] | null>(null);
  const [index, setIndex] = useState(0);
  const [ergebnisse, setErgebnisse] = useState<boolean[]>([]);
  const [fertig, setFertig] = useState(false);
  const [runde, setRunde] = useState(0);
  const [anders, setAnders] = useState(false);
  // Lernkartei-Stand während der Runde – daraus kommt die Stufe der Generator-Aufgaben
  const [karten, setKarten] = useState<Map<string, Karte>>(new Map());
  const [pause, setPause] = useState(false);
  const [minuten, setMinuten] = useState(() => gelernteMinuten(fokusLesen(), Date.now()));

  // Fokus-Timer: Lernzeit läuft ab Rundenstart, die Anzeige wird regelmäßig aufgefrischt.
  useEffect(() => {
    fokusAktivitaet();
    const t = setInterval(() => setMinuten(gelernteMinuten(fokusLesen(), Date.now())), 15_000);
    return () => clearInterval(t);
  }, []);

  // Runde aus der Lernkartei zusammenstellen: fällige zuerst, dann neue Aufgaben.
  // Im Fehlerheft nur Aufgaben, die zuletzt falsch waren.
  useEffect(() => {
    let abbruch = false;
    kartenFuerModul(profil.id, modul.id).then((karten) => {
      if (abbruch) return;
      setKarten(karten);
      const jetzt = Date.now();
      setAufgaben(
        art === 'fehlerheft'
          ? waehleFehlerheft(modul.aufgaben, karten, RUNDEN_LAENGE)
          : auffuellen(waehleAufgaben(modul.aufgaben, karten, RUNDEN_LAENGE, jetzt), modul.aufgaben),
      );
    });
    return () => {
      abbruch = true;
    };
  }, [modul, profil.id, runde, art]);

  const aufgabe = aufgaben?.[index];
  const ergebnis: boolean | null = ergebnisse[index] ?? null;
  const regel = aufgabe && modul.regeln.find((r) => r.id === aufgabe.regel);
  const richtigZahl = ergebnisse.filter(Boolean).length;

  const beantwortet = (richtig: boolean) => {
    setErgebnisse((e) => {
      const neu = [...e];
      neu[index] = richtig;
      return neu;
    });
    if (aufgabe) {
      void speichereAntwort(profil.id, modul, aufgabe, richtig);
      const jetzt = Date.now();
      setKarten((alt) => {
        const k = alt.get(aufgabe.id);
        const neu = new Map(alt);
        neu.set(aufgabe.id, { ...(k ?? { profilId: profil.id, modulId: modul.id, aufgabeId: aufgabe.id, regelId: aufgabe.regel }), zuletzt: jetzt, ...naechsterZustand(k, richtig, jetzt) });
        return neu;
      });
    }
    const stand = fokusAktivitaet();
    setMinuten(gelernteMinuten(stand, Date.now()));
  };

  const weiter = () => {
    if (!aufgaben) return;
    // Pause erst zwischen zwei Aufgaben, nie mitten in einer
    if (istPauseFaellig(fokusLesen(), Date.now())) setPause(true);
    if (index + 1 >= aufgaben.length) setFertig(true);
    else {
      setIndex(index + 1);
      setAnders(false);
    }
  };

  const nochmal = () => {
    setAufgaben(null);
    setIndex(0);
    setErgebnisse([]);
    setFertig(false);
    setAnders(false);
    setRunde((r) => r + 1);
  };

  if (pause) {
    return (
      <Pause
        onFertig={() => {
          pauseGemacht();
          fokusAktivitaet();
          setMinuten(0);
          setPause(false);
        }}
      />
    );
  }

  if (aufgaben && aufgaben.length === 0) {
    return (
      <main className="seite schmal mitte fach-thema ergebnis" style={fachVars(modul.fach)}>
        <p className="leer-icon">📕✨</p>
        <h1>Dein Fehlerheft ist leer!</h1>
        <p className="ergebnis-text">Alle Fehler sind ausgebessert – stark!</p>
        <div className="knopf-reihe">
          <button type="button" className="knopf haupt gross" onClick={onEnde}>
            Zurück
          </button>
        </div>
      </main>
    );
  }

  if (!aufgaben || !aufgabe) return null;

  if (fertig) {
    const sterne = sterneFuer(richtigZahl, aufgaben.length);
    const text = ['Nicht aufgeben – beim nächsten Mal klappt es besser!', 'Guter Anfang! Übung macht den Meister.', 'Richtig gut – fast alles geschafft!', 'Fehlerfrei – stark!'][sterne];
    return (
      <main className="seite schmal mitte fach-thema ergebnis" style={fachVars(modul.fach)}>
        {sterne === 3 && <Konfetti />}
        <Sterne anzahl={sterne} />
        <h1>
          {richtigZahl} von {aufgaben.length} richtig
        </h1>
        <p className="ergebnis-text">{text}</p>
        <div className="punkte-reihe gross" aria-hidden="true">
          {aufgaben.map((_, i) => (
            <span key={i} className={'punkt ' + (ergebnisse[i] ? 'gut' : 'schlecht')} />
          ))}
        </div>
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
    <main className="seite fach-thema" style={fachVars(modul.fach)}>
      <header className="kopf runde-kopf">
        <button type="button" className="knopf klein leise" onClick={onEnde} aria-label="Runde beenden">
          ✕
        </button>
        <div className="punkte-reihe" aria-label={`Aufgabe ${index + 1} von ${aufgaben.length}`}>
          {aufgaben.map((_, i) => {
            let k = 'punkt';
            if (ergebnisse[i] === true) k += ' gut';
            else if (ergebnisse[i] === false) k += ' schlecht';
            else if (i === index) k += ' aktuell';
            return <span key={i} className={k} />;
          })}
        </div>
        <span className="fokus-anzeige" title="Gelernte Minuten seit der letzten Pause">
          ⏱ {Math.floor(minuten)} Min.
        </span>
        <span className="zaehler">
          {index + 1}/{aufgaben.length}
        </span>
      </header>

      {art === 'fehlerheft' && <p className="runde-art">📕 Fehlerheft – Aufgaben, die zuletzt falsch waren</p>}

      <div key={`${runde}-${index}`} className={'aufgabe-rahmen' + (ergebnis === true ? ' hupf' : ergebnis === false ? ' wackel' : '')}>
        <AufgabeView aufgabe={aufgabe} stufe={stufeAusFach(karten.get(aufgabe.id)?.fach ?? 0)} onAntwort={beantwortet} />
      </div>

      {ergebnis !== null && (
        <section className={'feedback ' + (ergebnis ? 'gut' : 'schlecht')} aria-live="polite">
          <p className="feedback-titel">
            {ergebnis ? `✓ ${LOB[(index + runde) % LOB.length]}` : '✗ Leider nicht'}
          </p>
          {aufgabe.erklaerung && <p>{aufgabe.erklaerung}</p>}
          {!ergebnis && regel?.merkspruch && <p className="merkspruch">💡 {regel.merkspruch}</p>}
          {!ergebnis && regel?.anders && !anders && (
            <button type="button" className="knopf klein anders-knopf" onClick={() => setAnders(true)}>
              🤔 Erklär's mir anders
            </button>
          )}
          {!ergebnis && regel?.anders && anders && (
            <div className="anders-box">
              <p className="anders-titel">Noch mal anders erklärt:</p>
              <p>{regel.anders}</p>
              <p className="beispiel">Beispiel: {regel.beispiel}</p>
              <VorleseKnopf text={`${regel.anders} Beispiel: ${regel.beispiel}`} klein />
            </div>
          )}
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
