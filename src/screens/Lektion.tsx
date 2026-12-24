// Eine Lektion eines Kurses: erst Entdecker-Karten, dann ein paar Fragen dazu.
// Falsch zählt hier nicht als Fehler: Die Karte kommt noch einmal, die Frage am Ende auch.
import { useState } from 'react';
import { Icon } from '../components/Icon';
import { Knopf } from '../components/Knopf';
import { KursBild } from '../components/KursBild';
import { SeitenKopf } from '../components/SeitenKopf';
import { Stempel } from '../components/Stempel';
import { VorleseKnopf } from '../components/Vorlesen';
import { speichereAntwort, speichereLektion, type Profil } from '../lib/db';
import { fachVars } from '../lib/faecher';
import { gelerntAm, kapitelGeschafft, lektionen, lektionsFragen } from '../lib/lektionen';
import type { LernKarte, Modul, Regel } from '../lib/types';
import { ladeBelohnung } from '../lib/useBelohnung';
import { useLernzeit } from '../lib/useLernzeit';
import { AufgabeView } from '../tasks/AufgabeView';

type Props = { modul: Modul; regel: Regel; profil: Profil; onNaechste: (regelId: string) => void; onEnde: () => void };

function KarteAnsicht({ karte }: { karte: LernKarte }) {
  return (
    <article className="card kurs-karte">
      {karte.bild && <KursBild name={karte.bild} orte={karte.orte} />}
      <div className="kurs-karte-text">
        <div className="kurs-karte-kopf">
          <h2>{karte.titel}</h2>
          <VorleseKnopf key={karte.titel} text={[karte.titel, karte.text, karte.merke].filter(Boolean).join('. ')} klein />
        </div>
        <p>{karte.text}</p>
        {karte.merke && (
          <p className="kurs-merke">
            <span className="cap o">Merk dir</span>
            {karte.merke}
          </p>
        )}
      </div>
    </article>
  );
}

export function Lektion({ modul, regel, profil, onNaechste, onEnde }: Props) {
  const karten = regel.karten!;
  const [phase, setPhase] = useState<'karten' | 'fragen' | 'fertig'>('karten');
  const [nr, setNr] = useState(0);
  const [fragen, setFragen] = useState(() => lektionsFragen(modul, regel.id));
  const [frage, setFrage] = useState(0);
  const [ergebnis, setErgebnis] = useState<boolean | null>(null);
  const [wiederholung] = useState(() => gelerntAm(modul.id, regel.id) !== undefined);
  const [stempelNeu, setStempelNeu] = useState(false);
  const [anzahl] = useState(fragen.length);
  const { gezaehlt } = useLernzeit(profil.id, modul.id);

  const aufgabe = fragen[frage];
  /** Diese Frage war schon einmal falsch und kommt zum zweiten Mal */
  const nochmal = frage >= anzahl;

  const beantwortet = (richtig: boolean) => {
    setErgebnis(richtig);
    if (!richtig) setFragen((f) => [...f, aufgabe]);
    if (nochmal) return;
    // Beim ersten Mal ist alles neu, da zählt kein Fehler; beim Wiederholen schon.
    gezaehlt(richtig || !wiederholung);
    if (richtig && !wiederholung) void speichereAntwort(profil.id, modul, aufgabe, true);
  };

  const weiter = async () => {
    if (frage + 1 < fragen.length) {
      setFrage(frage + 1);
      setErgebnis(null);
      window.scrollTo(0, 0);
      return;
    }
    const vorher = kapitelGeschafft(modul);
    await speichereLektion(profil.id, modul.id, regel.id);
    setStempelNeu(!vorher && kapitelGeschafft(modul));
    setPhase('fertig');
    window.scrollTo(0, 0);
    void ladeBelohnung(profil);
  };

  const alle = lektionen(modul);
  const offen = alle.filter((r) => gelerntAm(modul.id, r.id) === undefined);
  const schritte = karten.length + anzahl;
  const geschafft = phase === 'karten' ? nr : phase === 'fragen' ? karten.length + Math.min(frage, anzahl) : schritte;

  return (
    <main className="seite c-seite fach-thema kurs-lektion" style={fachVars(modul.fach)}>
      <SeitenKopf label={`${modul.titel} · Lektion ${alle.indexOf(regel) + 1} von ${alle.length}`} titel={regel.titel} onZurueck={onEnde} />
      <div className="kurs-schritte" role="progressbar" aria-valuemin={0} aria-valuemax={schritte} aria-valuenow={geschafft} aria-label="Fortschritt der Lektion">
        {Array.from({ length: schritte }, (_, i) => (
          <i key={i} className={(i < geschafft ? 'an' : i === geschafft ? 'jetzt' : '') + (i >= karten.length ? ' frage' : '')} />
        ))}
      </div>

      {phase === 'karten' && (
        <>
          <KarteAnsicht key={nr} karte={karten[nr]} />
          <div className="kurs-knoepfe">
            {nr > 0 && (
              <Knopf k="nc" onClick={() => setNr(nr - 1)}>
                Zurückblättern
              </Knopf>
            )}
            <Knopf k="pri" onClick={() => (nr + 1 < karten.length ? setNr(nr + 1) : setPhase('fragen'))}>
              {nr + 1 < karten.length ? 'Weiter' : 'Ausprobieren'}
            </Knopf>
          </div>
        </>
      )}

      {phase === 'fragen' && (
        <>
          <section className="c-karte c-aufgabe-karte">
            <span className="c-label">{nochmal ? 'Noch einmal' : `Frage ${frage + 1} von ${anzahl}`}</span>
            <div key={frage} className={'aufgabe-rahmen' + (ergebnis === true ? ' hupf' : '')}>
              <AufgabeView aufgabe={aufgabe} onAntwort={beantwortet} />
            </div>
          </section>
          {ergebnis !== null && (
            <>
              <section className={'c-karte c-feedback ' + (ergebnis ? 'gut' : 'halb')} aria-live="polite">
                <div className="c-feedback-links">
                  <span className="c-feedback-titel">
                    <Icon name={ergebnis ? 'haken' : 'auge'} />
                    {ergebnis ? 'Richtig!' : 'Schau noch einmal hin'}
                  </span>
                </div>
                <div className="c-feedback-rechts">
                  <p>{aufgabe.erklaerung}</p>
                  {!ergebnis && <p className="muted">Das zählt nicht als Fehler. Die Frage kommt gleich noch einmal.</p>}
                </div>
              </section>
              {!ergebnis && aufgabe.karte !== undefined && <KarteAnsicht karte={karten[aufgabe.karte]} />}
              <div className="kurs-knoepfe">
                <Knopf k="pri" autoFocus={ergebnis} onClick={() => void weiter()}>
                  Weiter
                </Knopf>
              </div>
            </>
          )}
        </>
      )}

      {phase === 'fertig' && (
        <section className="card kurs-fertig" aria-live="polite">
          {stempelNeu ? <Stempel modul={modul} neu /> : <Icon name="haken" groesse={56} className="kurs-fertig-haken" />}
          <h2>{stempelNeu ? 'Stempel verdient!' : 'Lektion geschafft!'}</h2>
          <p>
            {stempelNeu
              ? `Du hast das ganze Kapitel „${modul.titel}“ entdeckt.`
              : offen.length > 0
                ? `Noch ${offen.length} ${offen.length === 1 ? 'Lektion' : 'Lektionen'} bis zum Stempel in deinem Reisepass.`
                : 'Schön aufgefrischt!'}
          </p>
          <div className="kurs-knoepfe">
            {offen.length > 0 && <Knopf onClick={() => onNaechste(offen[0].id)}>Nächste Lektion</Knopf>}
            <Knopf k="pri" onClick={onEnde}>
              Zum Reisepass
            </Knopf>
          </div>
        </section>
      )}
    </main>
  );
}
