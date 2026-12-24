import { useEffect, useMemo, useState } from 'react';
import { Konfetti } from '../components/Feier';
import { Icon } from '../components/Icon';
import { Pause } from '../components/Pause';
import { VorleseKnopf } from '../components/Vorlesen';
import { findeModul } from '../lib/content';
import { sichtbar } from '../lib/ausgeblendet';
import { TicketKarte } from '../components/TicketKarte';
import { useTicket } from '../lib/useTicket';
import { blendeAus, kartenFuerModul, speichereAntwort, speichereRunde, type Karte, type Profil } from '../lib/db';
import { ladeBelohnung } from '../lib/useBelohnung';
import { fachVars } from '../lib/faecher';
import { fokusAktivitaet, fokusLesen, fokusMinuten, istPauseFaellig, pauseGemacht } from '../lib/fokus';
import { naechsterZustand, waehleAufgaben, waehleFehlerheft, RUNDEN_LAENGE, RUNDEN_LAENGE_GRUNDSCHULE } from '../lib/lernkartei';
import { istGrundschule } from '../lib/profil';
import { uhrText } from '../lib/lernzeit';
import { useLernzeit } from '../lib/useLernzeit';
import { tagesziel } from '../lib/belohnung';
import { tagIso } from '../lib/lernzeit';
import { feierFaellig, zuletztGezeigt } from '../lib/tagesziel';
import { erzeuge, stufeAusFach } from '../lib/mathe/generatoren';
import { aufgabeText, loesungText, tippBereitIn, tippsMoeglich, tippText, tippWarten, wertung, type TippStufe } from '../lib/tipps';
import { tageBis } from '../lib/klassenarbeit';
import { countdownText, heutigerFokus, kartenSchluessel, markiereErledigt, planeTagesrunde, planeThemenrunde, type PlanAufgabe } from '../lib/tagesplan';
import type { Aufgabe, Klassenarbeit, Modul, SpickThema } from '../lib/types';
import { AufgabeView } from '../tasks/AufgabeView';
import { useEnterTaste } from '../components/useEnterTaste';
import { Knopf } from '../components/Knopf';


/** Generator-Aufgaben gehen nie aus: Eine zu kurze Runde wird mit frisch erzeugten aufgefüllt. */
function auffuellen(auswahl: Aufgabe[], alle: Aufgabe[], laenge: number): Aufgabe[] {
  const generatoren = alle.filter((a) => a.typ === 'generator');
  const voll = [...auswahl];
  while (generatoren.length > 0 && voll.length < laenge) {
    voll.push(generatoren[Math.floor(Math.random() * generatoren.length)]);
  }
  return voll;
}

/** Was pro Aufgabe für den Rückblick am Ende gemerkt wird */
type Protokoll = { frage: string; antwort?: string; loesung: string };

const zahlText = (n: number) => n.toLocaleString('de-DE', { maximumFractionDigits: 1 });

const LOB = ['Super!', 'Richtig!', 'Genau!', 'Stark!', 'Klasse!', 'Volltreffer!'];

export type RundenArt = 'normal' | 'fehlerheft';

/** Woher die Aufgaben kommen: ein Modul (normal/Fehlerheft) oder der Tagesplan einer Klassenarbeit. */
export type RundenQuelle =
  | { art: RundenArt; modul: Modul }
  | { art: 'regel'; modul: Modul; regel: string }
  | { art: 'tagesplan'; arbeit: Klassenarbeit }
  | { art: 'thema'; arbeit: Klassenarbeit; thema: SpickThema };

type Props = { quelle: RundenQuelle; profil: Profil; onEnde: () => void; onMerkzettel: (modulId: string) => void; /** Tagesziel gerade erreicht: statt zurück erst zur Feier */ onTagesziel?: (modulIds: string[]) => void; onTicket: () => void };

export function Runde({ quelle, profil, onEnde, onMerkzettel, onTagesziel, onTicket }: Props) {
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
  const [protokoll, setProtokoll] = useState<Protokoll[]>([]);
  // Wartezeit bis zum nächsten Tipp: gezählt ab Beginn der Aufgabe bzw. ab dem letzten Tipp
  const [warte] = useState(tippWarten);
  const [tippSeit, setTippSeit] = useState(() => Date.now());
  const [uhr, setUhr] = useState(() => Date.now());
  // Lernkartei-Stand während der Runde (Schlüssel "modulId/aufgabeId") – daraus kommt die Stufe der Generator-Aufgaben
  const [karten, setKarten] = useState<Map<string, Karte>>(new Map());
  // Grundschule: kürzere Runden, Vorlese-Taste bei jeder Aufgabe
  const grundschule = istGrundschule(profil);
  const laenge = grundschule ? RUNDEN_LAENGE_GRUNDSCHULE : RUNDEN_LAENGE;
  const [pause, setPause] = useState(false);
  // Beginn der Runde (für die Abzeichen: Tempo, Runden pro Tag)
  const [rundenStart, setRundenStart] = useState(() => Date.now());

  // Fokus-Timer (Pause nach 25 Minuten, pro Profil einstellbar): läuft ab Rundenstart.
  useEffect(() => {
    fokusAktivitaet(profil.id);
  }, [profil.id]);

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
        setAufgaben(planeThemenrunde(quelle.arbeit, quelle.thema, module, alle, jetzt).slice(0, laenge));
        return;
      }
      if (quelle.art === 'tagesplan') {
        const module = quelle.arbeit.module.map((id) => findeModul(id)).filter((m): m is Modul => !!m);
        setFokus(heutigerFokus(quelle.arbeit, module, alle, jetzt).map((t) => t.titel));
        setAufgaben(planeTagesrunde(quelle.arbeit, module, alle, jetzt).slice(0, laenge));
        return;
      }
      const { modul } = quelle;
      if (quelle.art === 'regel') {
        const nurRegel = sichtbar(modul).filter((a) => a.regel === quelle.regel);
        setAufgaben(auffuellen(waehleAufgaben(nurRegel, listen[0], laenge, jetzt), nurRegel, laenge).map((aufgabe) => ({ modul, aufgabe })));
        return;
      }
      const auswahl =
        quelle.art === 'fehlerheft'
          ? waehleFehlerheft(sichtbar(modul), listen[0], laenge)
          : auffuellen(waehleAufgaben(sichtbar(modul), listen[0], laenge, jetzt), sichtbar(modul), laenge);
      setAufgaben(auswahl.map((aufgabe) => ({ modul, aufgabe })));
    });
    return () => {
      abbruch = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [art, herkunft, profil.id, runde]);

  // Uhr der Runde startet, sobald die Aufgaben da sind
  useEffect(() => {
    if (aufgaben && index === 0 && ergebnisse.length === 0) setRundenStart(Date.now());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [aufgaben === null, runde]);

  // Runde beendet: Ergebnis merken und Abzeichen prüfen – neue zeigt die App danach (Freischalt-Animation)
  useEffect(() => {
    if (!fertig || !aufgaben) return;
    let folge = 0;
    let fehlerFolge = 0;
    for (const e of ergebnisse) {
      folge = e === false ? folge + 1 : 0;
      fehlerFolge = Math.max(fehlerFolge, folge);
    }
    const gezaehlt = ergebnisse.map((e, i) => ({ e, h: hilfen[i] ?? 0 })).filter((x) => x.e !== undefined);
    const modulIds = [...new Set(aufgaben.map((a) => a.modul.id))];
    let zeit = 0;
    void speichereRunde({
        profilId: profil.id,
        start: rundenStart,
        ende: Date.now(),
        art: quelle.art,
        fach,
        modulIds,
        gesamt: gezaehlt.length,
        richtig: gezaehlt.filter((x) => x.e && x.h === 0).length,
        mitTipp: gezaehlt.filter((x) => x.e && x.h > 0 && x.h < 3).length,
        falsch: gezaehlt.filter((x) => !x.e).length,
        loesung: gezaehlt.filter((x) => x.h >= 3).length,
        fehlerFolge,
        punkte: ergebnisse.reduce((sum, e, i) => sum + wertung(e, hilfen[i] ?? 0), 0),
    }).then(() => {
      // kurz warten, damit erst das Ergebnis der Runde zu sehen ist
      zeit = window.setTimeout(() => void ladeBelohnung(profil), 900);
    });
    return () => clearTimeout(zeit);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fertig]);

  const aktuell = aufgaben?.[index];
  const lernzeit = useLernzeit(profil.id, aktuell?.modul.id);
  const ticket = useTicket(profil, fertig);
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

  const beantwortet = (richtig: boolean, hilfe: TippStufe = tipp, antwort?: string) => {
    if (ergebnisse[index] !== undefined) return;
    lernzeit.gezaehlt(richtig);
    if (aufgabe) {
      const eintrag: Protokoll = { frage: aufgabeText(aufgabe, erzeugt), antwort, loesung: loesungText(aufgabe, erzeugt) };
      setProtokoll((alt) => {
        const neu = [...alt];
        neu[index] = eintrag;
        return neu;
      });
    }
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
    fokusAktivitaet(profil.id);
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
    if (istPauseFaellig(fokusLesen(profil.id), Date.now(), fokusMinuten(profil))) setPause(true);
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
    lernzeit.neueRunde();
    setAufgaben(null);
    setIndex(0);
    setErgebnisse([]);
    setHilfen([]);
    setProtokoll([]);
    setFertig(false);
    setAnders(false);
    setTipp(0);
    setRunde((r) => r + 1);
  };

  if (pause) {
    return (
      <Pause
        minuten={fokusMinuten(profil)}
        onFertig={() => {
          pauseGemacht(profil.id);
          fokusAktivitaet(profil.id);
          setPause(false);
        }}
      />
    );
  }

  const titel = 'arbeit' in quelle ? quelle.arbeit.titel : quelle.modul.titel;

  if (aufgaben && aufgaben.length === 0) {
    return (
      <main className="seite fach-thema c-runde c-runde-leer" style={fachVars(fach)}>
        <section className="c-karte c-leer-karte">
          <span className="c-label c-fach-label">
            {fach} · {titel}
          </span>
          {art === 'fehlerheft' ? (
            <>
              <h1 className="c-ueberschrift-gross">Dein Fehlerheft ist leer!</h1>
              <p className="c-muted">Alle Fehler sind ausgebessert – stark!</p>
            </>
          ) : (
            <>
              <h1 className="c-ueberschrift-gross">Hier ist gerade nichts zu üben.</h1>
              <p className="c-muted">Alle Aufgaben sind als „Hatten wir noch nicht“ ausgeblendet. Auf der Modulseite kannst du sie wieder einblenden.</p>
            </>
          )}
          <div className="c-knoepfe">
            <Knopf type="button" k="pri" onClick={onEnde}>
              Zurück
            </Knopf>
          </div>
        </section>
      </main>
    );
  }

  if (!aufgaben || !aktuell || !aufgabe) return null;

  const falschZahl = ergebnisse.filter((e) => e === false).length;
  const segmentKlasse = (i: number) => {
    if (ergebnisse[i] === true) return (hilfen[i] ?? 0) > 0 ? 'halb' : 'gut';
    if (ergebnisse[i] === false) return 'schlecht';
    return i === index && !fertig ? 'aktuell' : '';
  };
  const segmente = (
    <span className="segs rd-segs" aria-hidden="true">
      {aufgaben.map((_, i) => (
        <i key={i} className={segmentKlasse(i) + (segmentKlasse(i) && segmentKlasse(i) !== 'aktuell' ? ' on' : '')} />
      ))}
    </span>
  );
  const zaehlerText = [
    `${richtigZahl - mitTippZahl} richtig`,
    falschZahl > 0 ? `${falschZahl} falsch` : '',
    mitTippZahl > 0 ? `${mitTippZahl} mit Tipp` : '',
  ]
    .filter(Boolean)
    .join(' · ');

  if (fertig) {
    const prozent = Math.round((punkte / aufgaben.length) * 100);
    const zielMs = tagesziel(profil, tagIso(Date.now())) * 60_000;
    const zielJetzt = lernzeit.heuteMs >= zielMs && lernzeit.heuteMs - lernzeit.rundeMs < zielMs;
    const feier = !!onTagesziel && feierFaellig(lernzeit.heuteMs, zielMs / 60_000, zuletztGezeigt(profil.id), tagIso(Date.now()));
    const zielRest = Math.ceil((zielMs - lernzeit.heuteMs) / 60_000);
    const text =
      prozent === 100
        ? 'Fehlerfrei – stark!'
        : prozent >= 70
          ? 'Richtig gut – fast alles geschafft!'
          : prozent > 0
            ? 'Guter Anfang! Übung macht den Meister.'
            : 'Nicht aufgeben – beim nächsten Mal klappt es besser!';
    const nochmalUeben = aufgaben.map((_, i) => i).filter((i) => ergebnisse[i] === false || (hilfen[i] ?? 0) > 0);
    return (
      <main className="seite fach-thema c-runde c-ergebnis" style={fachVars(fach)}>
        {prozent === 100 && <Konfetti />}
        <header className="card hdr rd-ergebnis-kopf">
          <div className="t">
            <div className="cap ell rd-fach">
              {fach} · {titel}
            </div>
            <h1>Runde beendet</h1>
          </div>
        </header>

        <div className="c-ergebnis-oben">
          <section className="c-karte c-geschafft-karte" aria-label="Ergebnis">
            <span className="c-label c-akzent">{prozent >= 50 ? 'Geschafft' : 'Runde vorbei'}</span>
            <span className="c-ergebnis-zeile">
              <span className="c-ergebnis-zahl">{prozent}</span>
              <span className="c-ergebnis-prozent">%</span>
              <span className="c-muted">
                {zahlText(punkte)} von {aufgaben.length} Punkten
              </span>
            </span>
            {segmente}
            <span className="c-legende">
              <span>
                <span className="c-quadrat gut" /> {richtigZahl - mitTippZahl} richtig
              </span>
              {mitTippZahl > 0 && (
                <span>
                  <span className="c-quadrat halb" /> {mitTippZahl} mit Tipp
                </span>
              )}
              {falschZahl > 0 && (
                <span>
                  <span className="c-quadrat schlecht" /> {falschZahl} falsch
                </span>
              )}
            </span>
            <span className="c-text-muted-14">
              {text}
              {mitTippZahl > 0 && ' Aufgaben mit Tipp zählen halb und kommen bald noch mal dran.'}
            </span>
          </section>

          <div className="c-ergebnis-rechts">
            <section className="c-karte" aria-label="Lernzeit">
              <span className="c-label">Lernzeit</span>
              <span className="c-ziel-zeile">
                <span className="c-zahl">{uhrText(lernzeit.rundeMs)}</span>
                <span className="c-muted">Minuten in dieser Runde</span>
              </span>
              {zielJetzt ? (
                <span className="c-erfolg-zeile">
                  <Icon name="haken" groesse={18} /> Tagesziel für heute geschafft!
                </span>
              ) : (
                zielRest > 0 && (
                  <span className="c-text-muted-14">
                    Noch {zielRest} {zielRest === 1 ? 'Minute' : 'Minuten'} bis zum Tagesziel.
                  </span>
                )
              )}
            </section>
            {quelle.art === 'tagesplan' && (
              <section className="c-karte" aria-label="Tagesplan">
                <span className="c-label">Tagesplan</span>
                <span className="c-erfolg-zeile">
                  <Icon name="haken" groesse={18} /> Für heute geschafft!
                </span>
                <span className="c-text-muted-14">Die Arbeit ist {countdownText(tageBis(quelle.arbeit.datum, Date.now()))}.</span>
              </section>
            )}
          </div>
        </div>

        {!feier && ticket?.zielGeschafft && <TicketKarte stand={ticket} onTicket={onTicket} />}

        {nochmalUeben.length > 0 && (
          <section className="c-karte c-rueckblick" aria-label="Das solltest du nochmal üben">
            <span className="c-zeile-zwischen">
              <span className="c-label">Das solltest du nochmal üben</span>
              <span className="c-label-text">
                {nochmalUeben.length} {nochmalUeben.length === 1 ? 'Aufgabe' : 'Aufgaben'}
                {falschZahl > 0 && ' · Falsche landen im Fehlerheft'}
              </span>
            </span>
            <div className="c-rueckblick-tabelle" role="table">
              <div className="c-rueckblick-zeile c-label" role="row">
                <span role="columnheader">Aufgabe</span>
                <span role="columnheader">Deine Antwort</span>
                <span role="columnheader">Richtig</span>
              </div>
              {nochmalUeben.map((i) => {
                const pr = protokoll[i];
                const falsch = ergebnisse[i] === false;
                return (
                  <div key={i} className="c-rueckblick-zeile" role="row">
                    <span role="cell">{pr?.frage}</span>
                    <span role="cell" className={falsch ? 'c-falsch-text' : 'c-halb-text'}>
                      {hilfen[i] === 3 ? 'Lösung angesehen' : falsch ? (pr?.antwort ?? '–') : 'mit Tipp richtig'}
                    </span>
                    <span role="cell" className="c-richtig-text">
                      {pr?.loesung}
                    </span>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        <footer className="c-runde-fuss">
          {feier ? (
            <Knopf type="button" k="pri" className="c-fuss-haupt sp" onClick={() => onTagesziel?.([...new Set(aufgaben.map((a) => a.modul.id))])} autoFocus>
              Weiter
              <Icon name="pfeil" groesse={18} />
            </Knopf>
          ) : (
            <>
              <Knopf type="button" onClick={onEnde}>
                Fertig
              </Knopf>
              <Knopf type="button" k="pri" className="c-fuss-haupt" onClick={nochmal} autoFocus>
                Noch eine Runde
              </Knopf>
            </>
          )}
        </footer>
      </main>
    );
  }

  const artText =
    art === 'fehlerheft'
      ? 'Fehlerheft – Aufgaben, die zuletzt falsch waren'
      : quelle.art === 'regel'
        ? `Nur „${quelle.modul.regeln.find((r) => r.id === quelle.regel)?.titel}“`
        : quelle.art === 'thema'
          ? `${quelle.arbeit.titel} · nur „${quelle.thema.titel}“`
          : quelle.art === 'tagesplan'
            ? `Tagesplan${fokus.length > 0 ? ` · Heute vor allem: ${fokus.join(', ')}` : ''}`
            : '';
  const zeigeLoesung = tipp === 3;
  const feedbackArt = zeigeLoesung ? 'halb' : ergebnis ? (tipp > 0 ? 'halb' : 'gut') : 'schlecht';
  const antwort = protokoll[index]?.antwort;

  return (
    <main className="seite fach-thema c-runde" style={fachVars(fach)}>
      <header className="card hdr rd-kopf">
        <Knopf k="sm nc" onClick={onEnde} aria-label="Runde beenden und zurück">
          <Icon name="zurueck" groesse={18} />
          Zurück
        </Knopf>
        <div className="t rd-name">
          <div className="cap ell rd-fach">{fach}</div>
          <h1 className="ell">{titel}</h1>
        </div>
        <div className="grow rd-fortschritt" aria-label={`Aufgabe ${index + 1} von ${aufgaben.length}`}>
          {segmente}
          <span className="row small dim rd-zaehler">
            <span>
              Aufgabe {index + 1} von {aufgaben.length}
            </span>
            {ergebnisse.length > 0 && <span className="sp">{zaehlerText}</span>}
          </span>
        </div>
        <div className="acts">
          <span className="tag rd-uhr" title="Heute gelernt (nur aktive Zeit)" aria-label={`Heute gelernt: ${uhrText(lernzeit.heuteMs)}`}>
            <Icon name="uhr" groesse={16} />
            {uhrText(lernzeit.heuteMs)}
          </span>
        </div>
      </header>

      <div className="c-runde-mitte">
        <section className={'c-karte c-aufgabe-karte' + (ergebnis === null ? '' : ' beantwortet')}>
          {artText && <span className="c-label">{artText}</span>}
          {grundschule && aufgabe.typ !== 'karteikarte' && (
            <div className="gs-vorlesen">
              <VorleseKnopf key={`${runde}-${index}`} text={aufgabeText(aufgabe, erzeugt)} klein />
            </div>
          )}
          <div
            key={`${runde}-${index}-${aufgaben.length}`}
            className={'aufgabe-rahmen' + (zeigeLoesung ? ' gesperrt' : ergebnis === true ? ' hupf' : ergebnis === false ? ' wackel' : '')}
            inert={zeigeLoesung}
          >
            <AufgabeView aufgabe={aufgabe} stufe={stufeAusFach(karten.get(schluessel)?.fach ?? 0)} vorgabe={erzeugt} onAntwort={(richtig, gegeben, mitHilfe) => {
                const hilfe: TippStufe = mitHilfe && tipp === 0 ? 1 : tipp;
                setTipp(hilfe);
                beantwortet(richtig, hilfe, gegeben);
              }} />
          </div>
        </section>

        {ergebnis === null && hinweise.length > 0 && (
          <aside className="c-tipp-spalte" aria-label="Tipps">
            {tipp > 0 && (
              <section className="c-karte c-tipp-karte" aria-live="polite">
                {hinweise.slice(0, Math.min(tipp, 2)).map((h, i) => (
                  <div key={i} className="c-tipp-eintrag">
                    <span className="c-tipp-kopf">
                      <Icon name="tipp" className="c-tipp-icon" /> Tipp {i + 1} von {hinweise.length}
                    </span>
                    <p>{h}</p>
                  </div>
                ))}
                <span className="c-klein c-warn-text">Mit Tipp zählt die Aufgabe halb.</span>
              </section>
            )}
            {tipp < hinweise.length && (
              <Knopf k="sm wide" className="c-voll" disabled={tippIn > 0} onClick={() => naechsteStufe((tipp + 1) as TippStufe)}>
                <Icon name="tipp" className="c-icon-akzent" />
                {tipp === 0 ? 'Tipp' : 'Noch einen Tipp'}
                {tippIn > 0 && <span className="c-muted"> in {tippIn} s</span>}
              </Knopf>
            )}
            {aufgabe.typ !== 'karteikarte' && tipp > 0 && tipp >= hinweise.length && (
              <Knopf
                type="button"
                k="sm wide nc" className="c-voll"
                disabled={tippIn > 0}
                onClick={() => {
                  setTipp(3);
                  beantwortet(false, 3);
                }}
              >
                <Icon name="auge" />
                Lösung zeigen
                {tippIn > 0 && <span> in {tippIn} s</span>}
              </Knopf>
            )}
          </aside>
        )}
      </div>

      {ergebnis !== null && (
        <>
          <section className={'c-karte c-feedback ' + feedbackArt} aria-live="polite">
            <div className="c-feedback-links">
              <span className="c-feedback-titel">
                <Icon name={zeigeLoesung ? 'auge' : ergebnis ? 'haken' : 'kreuz'} />
                {zeigeLoesung
                  ? 'So geht es'
                  : ergebnis
                    ? tipp > 0
                      ? 'Richtig – mit Hilfe zählt es halb'
                      : LOB[(index + runde) % LOB.length]
                    : 'Leider falsch'}
              </span>
              {!ergebnis && (
                <dl className="c-antwort-liste">
                  {!zeigeLoesung && antwort && (
                    <>
                      <dt>Deine Antwort</dt>
                      <dd className="c-falsch-text">{antwort}</dd>
                    </>
                  )}
                  <dt>{zeigeLoesung ? 'Lösung' : 'Richtig wäre'}</dt>
                  <dd className="c-richtig-text c-loesung">{loesungText(aufgabe, erzeugt)}</dd>
                </dl>
              )}
            </div>
            {(aufgabe.erklaerung || (!ergebnis && regel?.merkspruch) || anders) && (
              <div className="c-feedback-rechts">
                <span className="c-label">Warum?</span>
                {aufgabe.erklaerung && <p>{aufgabe.erklaerung}</p>}
                {!ergebnis && regel?.merkspruch && (
                  <p className="c-muted">
                    <span className="c-label c-akzent">Merkspruch</span> {regel.merkspruch}
                  </p>
                )}
                {!ergebnis && regel?.anders && anders && (
                  <div className="c-anders">
                    <span className="c-label">Noch mal anders erklärt</span>
                    <p>{regel.anders}</p>
                    <p className="c-muted">Beispiel: {regel.beispiel}</p>
                    <VorleseKnopf text={`${regel.anders} Beispiel: ${regel.beispiel}`} klein />
                  </div>
                )}
              </div>
            )}
          </section>
          {!ergebnis && (
            <p className="c-streifen c-hinweis-zeile">
              <Icon name="nochmal" groesse={18} className="c-icon-akzent" />
              Diese Aufgabe kommt ins Fehlerheft und bald wieder dran.
            </p>
          )}
        </>
      )}

      <footer className="c-runde-fuss">
        <span className="c-fuss-links">
          {ergebnis === null && (
            <Knopf k="sm nc" onClick={ueberspringen}>
              Hatten wir noch nicht
            </Knopf>
          )}
          {ergebnis === false && regel?.anders && !anders && (
            <Knopf k="sm nc" onClick={() => setAnders(true)}>
              Erklär's mir anders
            </Knopf>
          )}
          {ergebnis === false && (
            <Knopf k="sm nc" onClick={() => onMerkzettel(aktuell.modul.id)}>
              Merkzettel
            </Knopf>
          )}
        </span>
        {ergebnis !== null && (
          <Knopf type="button" k="pri" className="c-fuss-haupt" onClick={weiter} autoFocus>
            {index + 1 >= aufgaben.length ? 'Ergebnis' : 'Weiter'}
            <Icon name="pfeil" groesse={18} />
          </Knopf>
        )}
      </footer>
    </main>
  );
}
