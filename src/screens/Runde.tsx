import { useEffect, useMemo, useState } from 'react';
import { Konfetti, Sterne } from '../components/Feier';
import { Pause } from '../components/Pause';
import { VorleseKnopf } from '../components/Vorlesen';
import { findeModul } from '../lib/content';
import { sichtbar } from '../lib/ausgeblendet';
import { blendeAus, kartenFuerModul, speichereAntwort, type Karte, type Profil } from '../lib/db';
import { fachVars } from '../lib/faecher';
import { fokusAktivitaet, fokusLesen, istPauseFaellig, pauseGemacht } from '../lib/fokus';
import { naechsterZustand, waehleAufgaben, waehleFehlerheft } from '../lib/lernkartei';
import { uhrText } from '../lib/lernzeit';
import { useLernzeit } from '../lib/useLernzeit';
import { tagesziel } from '../lib/belohnung';
import { tagIso } from '../lib/lernzeit';
import { erzeuge, stufeAusFach } from '../lib/mathe/generatoren';
import { loesungText, tippBereitIn, tippsMoeglich, tippText, tippWarten, wertung, type TippStufe } from '../lib/tipps';
import { tageBis } from '../lib/klassenarbeit';
import { countdownText, heutigerFokus, kartenSchluessel, markiereErledigt, planeTagesrunde, planeThemenrunde, type PlanAufgabe } from '../lib/tagesplan';
import type { Aufgabe, Klassenarbeit, Modul, SpickThema } from '../lib/types';
import { AufgabeView } from '../tasks/AufgabeView';
import { useEnterTaste } from '../components/useEnterTaste';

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

/** Woher die Aufgaben kommen: ein Modul (normal/Fehlerheft) oder der Tagesplan einer Klassenarbeit. */
export type RundenQuelle =
  | { art: RundenArt; modul: Modul }
  | { art: 'regel'; modul: Modul; regel: string }
  | { art: 'tagesplan'; arbeit: Klassenarbeit }
  | { art: 'thema'; arbeit: Klassenarbeit; thema: SpickThema };

type Props = { quelle: RundenQuelle; profil: Profil; onEnde: () => void; onMerkzettel: (modulId: string) => void };

export function Runde({ quelle, profil, onEnde, onMerkzettel }: Props) {
  useEnterTaste();
  const art = quelle.art;
  const fach = 'arbeit' in quelle ? quelle.arbeit.fach : quelle.modul.fach;
  // Modul und Arbeit sind feste Objekte – daran hängt das Zusammenstellen, nicht am Quelle-Objekt selbst
  const herkunft = quelle.art === 'thema' ? quelle.thema : 'arbeit' in quelle ? quelle.arbeit : quelle.modul;
  const [aufgaben, setAufgaben] = useState<PlanAufgabe[] | null>(null);
  const [fokus, setFokus] = useState<string[]>([]);
  const [index, setIndex] = useState(0);
  const [ergebnisse, setErgebnisse] = useState<boolean[]>([]);
  const [fertig, setFertig] = useState(false);
  const [runde, setRunde] = useState(0);
  const [anders, setAnders] = useState(false);
  // Tipp-Stufe der aktuellen Aufgabe und genutzte Hilfe pro Aufgabe der Runde
  const [tipp, setTipp] = useState<TippStufe>(0);
  const [hilfen, setHilfen] = useState<TippStufe[]>([]);
  // Wartezeit bis zum nächsten Tipp: gezählt ab Beginn der Aufgabe bzw. ab dem letzten Tipp
  const [warte] = useState(tippWarten);
  const [tippSeit, setTippSeit] = useState(() => Date.now());
  const [uhr, setUhr] = useState(() => Date.now());
  // Lernkartei-Stand während der Runde (Schlüssel "modulId/aufgabeId") – daraus kommt die Stufe der Generator-Aufgaben
  const [karten, setKarten] = useState<Map<string, Karte>>(new Map());
  const [pause, setPause] = useState(false);

  // Fokus-Timer (Pause nach 10 Minuten): läuft ab Rundenstart.
  useEffect(() => {
    fokusAktivitaet();
  }, []);

  // Runde aus der Lernkartei zusammenstellen: fällige zuerst, dann neue Aufgaben.
  // Im Fehlerheft nur Aufgaben, die zuletzt falsch waren. Tagesplan: Schwerpunkt auf schwachen Themen.
  useEffect(() => {
    let abbruch = false;
    const modulIds = 'arbeit' in quelle ? quelle.arbeit.module : [quelle.modul.id];
    Promise.all(modulIds.map((id) => kartenFuerModul(profil.id, id))).then((listen) => {
      if (abbruch) return;
      const alle = new Map<string, Karte>();
      listen.forEach((m, i) => m.forEach((k, aufgabeId) => alle.set(kartenSchluessel(modulIds[i], aufgabeId), k)));
      setKarten(alle);
      const jetzt = Date.now();
      if (quelle.art === 'thema') {
        const module = quelle.arbeit.module.map((id) => findeModul(id)).filter((m): m is Modul => !!m);
        setAufgaben(planeThemenrunde(quelle.arbeit, quelle.thema, module, alle, jetzt));
        return;
      }
      if (quelle.art === 'tagesplan') {
        const module = quelle.arbeit.module.map((id) => findeModul(id)).filter((m): m is Modul => !!m);
        setFokus(heutigerFokus(quelle.arbeit, module, alle, jetzt).map((t) => t.titel));
        setAufgaben(planeTagesrunde(quelle.arbeit, module, alle, jetzt));
        return;
      }
      const { modul } = quelle;
      if (quelle.art === 'regel') {
        const nurRegel = sichtbar(modul).filter((a) => a.regel === quelle.regel);
        setAufgaben(auffuellen(waehleAufgaben(nurRegel, listen[0], RUNDEN_LAENGE, jetzt), nurRegel).map((aufgabe) => ({ modul, aufgabe })));
        return;
      }
      const auswahl =
        quelle.art === 'fehlerheft'
          ? waehleFehlerheft(sichtbar(modul), listen[0], RUNDEN_LAENGE)
          : auffuellen(waehleAufgaben(sichtbar(modul), listen[0], RUNDEN_LAENGE, jetzt), sichtbar(modul));
      setAufgaben(auswahl.map((aufgabe) => ({ modul, aufgabe })));
    });
    return () => {
      abbruch = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [art, herkunft, profil.id, runde]);

  const aktuell = aufgaben?.[index];
  const lernzeit = useLernzeit(profil.id, aktuell?.modul.id);
  const aufgabe = aktuell?.aufgabe;
  const ergebnis: boolean | null = ergebnisse[index] ?? null;
  const regel = aktuell && aktuell.modul.regeln.find((r) => r.id === aktuell.aufgabe.regel);
  const schluessel = aktuell ? kartenSchluessel(aktuell.modul.id, aktuell.aufgabe.id) : '';
  const richtigZahl = ergebnisse.filter(Boolean).length;
  const mitTippZahl = ergebnisse.filter((e, i) => e && (hilfen[i] ?? 0) > 0 && (hilfen[i] ?? 0) < 3).length;
  const punkte = ergebnisse.reduce((s, e, i) => s + wertung(e, hilfen[i] ?? 0), 0);

  // Rechenaufgaben hier erzeugen (nicht erst in der Aufgabe), damit Tipp und Lösung dieselben Zahlen kennen
  const erzeugt = useMemo(
    () => (aufgabe?.typ === 'generator' ? erzeuge(aufgabe, stufeAusFach(karten.get(schluessel)?.fach ?? 0)) : undefined),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [aufgabe, runde, index, aufgaben?.length],
  );
  useEffect(() => {
    setTippSeit(Date.now());
    setUhr(Date.now());
  }, [runde, index, aufgaben?.length]);
  const tippIn = tippBereitIn(tippSeit, tipp, uhr, warte);
  const ergebnisDa = ergebnisse[index] !== undefined;
  useEffect(() => {
    if (tippIn <= 0 || ergebnisDa) return;
    const t = setInterval(() => setUhr(Date.now()), 500);
    return () => clearInterval(t);
  }, [tippIn, ergebnisDa]);
  const naechsteStufe = (stufe: TippStufe) => {
    setTipp(stufe);
    setTippSeit(Date.now());
    setUhr(Date.now());
  };

  const hinweise = aufgabe && tippsMoeglich(aufgabe) ? [tippText(aufgabe, regel, 1, erzeugt), tippText(aufgabe, regel, 2, erzeugt)].filter((t): t is string => !!t) : [];

  const beantwortet = (richtig: boolean, hilfe: TippStufe = tipp) => {
    if (ergebnisse[index] !== undefined) return;
    lernzeit.gezaehlt(richtig);
    setHilfen((h) => {
      const neu = [...h];
      neu[index] = hilfe;
      return neu;
    });
    setErgebnisse((e) => {
      const neu = [...e];
      neu[index] = richtig;
      return neu;
    });
    if (aktuell) {
      const { modul, aufgabe } = aktuell;
      void speichereAntwort(profil.id, modul, aufgabe, richtig, hilfe);
      const jetzt = Date.now();
      setKarten((alt) => {
        const k = alt.get(schluessel);
        const neu = new Map(alt);
        neu.set(schluessel, { ...(k ?? { profilId: profil.id, modulId: modul.id, aufgabeId: aufgabe.id, regelId: aufgabe.regel }), zuletzt: jetzt, ...naechsterZustand(k, richtig, jetzt, hilfe > 0) });
        return neu;
      });
    }
    fokusAktivitaet();
  };

  /** „Hatten wir noch nicht“: Aufgabe für dieses Kind ausblenden und aus der Runde nehmen – zählt nicht als Fehler. */
  const ueberspringen = () => {
    if (!aufgaben || !aktuell) return;
    void blendeAus(profil.id, aktuell.modul.id, aktuell.aufgabe.id);
    // Dieselbe Aufgabe kann (als Rechenaufgabe) mehrmals in der Runde stecken – alle späteren raus
    const rest = aufgaben.filter((p, i) => i < index || p.modul.id !== aktuell.modul.id || p.aufgabe.id !== aktuell.aufgabe.id);
    setAufgaben(rest);
    setAnders(false);
    setTipp(0);
    if (index >= rest.length) {
      if (index === 0) onEnde();
      else setFertig(true);
    }
  };

  const weiter = () => {
    if (!aufgaben) return;
    // Pause erst zwischen zwei Aufgaben, nie mitten in einer
    if (istPauseFaellig(fokusLesen(), Date.now())) setPause(true);
    if (index + 1 >= aufgaben.length) {
      if (quelle.art === 'tagesplan') markiereErledigt(profil.id, quelle.arbeit.id, Date.now());
      setFertig(true);
    }
    else {
      setIndex(index + 1);
      setAnders(false);
      setTipp(0);
    }
  };

  const nochmal = () => {
    setAufgaben(null);
    setIndex(0);
    setErgebnisse([]);
    setHilfen([]);
    setFertig(false);
    setAnders(false);
    setTipp(0);
    setRunde((r) => r + 1);
  };

  if (pause) {
    return (
      <Pause
        onFertig={() => {
          pauseGemacht();
          fokusAktivitaet();
          setPause(false);
        }}
      />
    );
  }

  if (aufgaben && aufgaben.length === 0) {
    return (
      <main className="seite schmal mitte fach-thema ergebnis" style={fachVars(fach)}>
        {art === 'fehlerheft' ? (
          <>
            <p className="leer-icon">📕✨</p>
            <h1>Dein Fehlerheft ist leer!</h1>
            <p className="ergebnis-text">Alle Fehler sind ausgebessert – stark!</p>
          </>
        ) : (
          <>
            <p className="leer-icon">⏭</p>
            <h1>Hier ist gerade nichts zu üben.</h1>
            <p className="ergebnis-text">Alle Aufgaben sind als „Hatten wir noch nicht“ ausgeblendet. Auf der Modulseite kannst du sie wieder einblenden.</p>
          </>
        )}
        <div className="knopf-reihe">
          <button type="button" className="knopf haupt gross" onClick={onEnde}>
            Zurück
          </button>
        </div>
      </main>
    );
  }

  if (!aufgaben || !aktuell || !aufgabe) return null;

  if (fertig) {
    const sterne = sterneFuer(punkte, aufgaben.length);
    const zielMs = tagesziel(profil, tagIso(Date.now())) * 60_000;
    const zielJetzt = lernzeit.heuteMs >= zielMs && lernzeit.heuteMs - lernzeit.rundeMs < zielMs;
    const zielRest = Math.ceil((zielMs - lernzeit.heuteMs) / 60_000);
    const text = ['Nicht aufgeben – beim nächsten Mal klappt es besser!', 'Guter Anfang! Übung macht den Meister.', 'Richtig gut – fast alles geschafft!', 'Fehlerfrei – stark!'][sterne];
    return (
      <main className="seite schmal mitte fach-thema ergebnis" style={fachVars(fach)}>
        {sterne === 3 && <Konfetti />}
        <Sterne anzahl={sterne} />
        <h1>
          {richtigZahl} von {aufgaben.length} richtig
        </h1>
        {mitTippZahl > 0 && (
          <p className="feld-hinweis">
            💡 davon {mitTippZahl} mit Tipp – die zählen halb und kommen bald noch mal dran.
          </p>
        )}
        <p className="ergebnis-text">{text}</p>
        {quelle.art === 'tagesplan' && (
          <p className="tagesplan-geschafft">
            📅 Tagesplan für heute geschafft! Die Arbeit ist {countdownText(tageBis(quelle.arbeit.datum, Date.now()))}.
          </p>
        )}
        {zielJetzt ? (
          <p className="tagesziel-geschafft">🎯 Tagesziel für heute geschafft!</p>
        ) : (
          zielRest > 0 && (
            <p className="feld-hinweis">
              🎯 Noch {zielRest} {zielRest === 1 ? 'Minute' : 'Minuten'} bis zum Tagesziel.
            </p>
          )
        )}
        <div className="punkte-reihe gross" aria-hidden="true">
          {aufgaben.map((_, i) => (
            <span key={i} className={'punkt ' + (ergebnisse[i] ? (wertung(true, hilfen[i] ?? 0) < 1 ? 'halb' : 'gut') : 'schlecht')} />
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
    <main className="seite fach-thema" style={fachVars(fach)}>
      <header className="kopf runde-kopf">
        <button type="button" className="knopf klein leise" onClick={onEnde} aria-label="Runde beenden">
          ✕
        </button>
        <div className="punkte-reihe" aria-label={`Aufgabe ${index + 1} von ${aufgaben.length}`}>
          {aufgaben.map((_, i) => {
            let k = 'punkt';
            if (ergebnisse[i] === true) k += (hilfen[i] ?? 0) > 0 ? ' halb' : ' gut';
            else if (ergebnisse[i] === false) k += ' schlecht';
            else if (i === index) k += ' aktuell';
            return <span key={i} className={k} />;
          })}
        </div>
        <span className="fokus-anzeige" title="Heute gelernt (nur aktive Zeit)" aria-label={`Heute gelernt: ${uhrText(lernzeit.heuteMs)}`}>
          ⏱ {uhrText(lernzeit.heuteMs)}
        </span>
        <span className="zaehler">
          {index + 1}/{aufgaben.length}
        </span>
      </header>

      {art === 'fehlerheft' && <p className="runde-art">📕 Fehlerheft – Aufgaben, die zuletzt falsch waren</p>}
      {quelle.art === 'regel' && (
        <p className="runde-art">🎯 Nur „{quelle.modul.regeln.find((r) => r.id === quelle.regel)?.titel}“</p>
      )}
      {quelle.art === 'thema' && (
        <p className="runde-art">
          🎯 {quelle.arbeit.titel} · nur „{quelle.thema.titel}“
        </p>
      )}
      {quelle.art === 'tagesplan' && (
        <p className="runde-art">
          📅 Tagesplan · {quelle.arbeit.titel}
          {fokus.length > 0 && <> · Heute vor allem: {fokus.join(', ')}</>}
        </p>
      )}

      <div
        key={`${runde}-${index}-${aufgaben.length}`}
        className={'aufgabe-rahmen' + (tipp === 3 ? ' gesperrt' : ergebnis === true ? ' hupf' : ergebnis === false ? ' wackel' : '')}
        inert={tipp === 3}
      >
        <AufgabeView aufgabe={aufgabe} stufe={stufeAusFach(karten.get(schluessel)?.fach ?? 0)} vorgabe={erzeugt} onAntwort={(richtig) => beantwortet(richtig)} />
      </div>

      {tipp > 0 && (
        <section className="tipp-box" aria-live="polite">
          {hinweise.slice(0, Math.min(tipp, 2)).map((h, i) => (
            <p key={i} className="tipp-text">
              💡 <strong>Tipp {i + 1}:</strong> {h}
            </p>
          ))}
          {tipp === 3 && (
            <div className="loesung-box">
              <p className="tipp-text">
                👀 <strong>Lösung:</strong>
              </p>
              <p className="loesung-text">{loesungText(aufgabe, erzeugt)}</p>
            </div>
          )}
        </section>
      )}

      {ergebnis === null && (
        <div className="ueberspringen-zeile">
          {hinweise.length > 0 && tipp < hinweise.length && (
            <button type="button" className="knopf klein tipp-knopf" disabled={tippIn > 0} onClick={() => naechsteStufe((tipp + 1) as TippStufe)}>
              💡 {tipp === 0 ? 'Tipp' : 'Noch ein Tipp'}
              {tippIn > 0 && <span className="tipp-countdown"> in {tippIn} s</span>}
            </button>
          )}
          {aufgabe.typ !== 'karteikarte' && tipp > 0 && tipp >= hinweise.length && (
            <button
              type="button"
              className="knopf klein tipp-knopf"
              disabled={tippIn > 0}
              onClick={() => {
                setTipp(3);
                beantwortet(false, 3);
              }}
            >
              👀 Lösung zeigen
              {tippIn > 0 && <span className="tipp-countdown"> in {tippIn} s</span>}
            </button>
          )}
          <button type="button" className="knopf klein leise" onClick={ueberspringen}>
            ⏭ Hatten wir noch nicht
          </button>
        </div>
      )}

      {ergebnis !== null && (
        <section className={'feedback ' + (tipp === 3 ? 'halb' : ergebnis ? 'gut' : 'schlecht')} aria-live="polite">
          <p className="feedback-titel">
            {tipp === 3
              ? '👀 So geht es – beim nächsten Mal schaffst du es selbst!'
              : ergebnis
                ? tipp > 0
                  ? '✓ Richtig – mit Tipp zählt es halb.'
                  : `✓ ${LOB[(index + runde) % LOB.length]}`
                : '✗ Leider nicht'}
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
              <button type="button" className="knopf" onClick={() => onMerkzettel(aktuell.modul.id)}>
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
