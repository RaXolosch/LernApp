import { useEffect, useRef, useState } from 'react';
import { Icon } from '../components/Icon';
import { ProbeAuswertung } from '../components/ProbeAuswertung';
import {
  antwortenFuerModule,
  fruehereProben,
  letzteProbenAufgaben,
  speichereAntwort,
  speichereProbe,
  type ProbeErgebnis,
  type ProbeZeile,
  type Profil,
} from '../lib/db';
import { datumLang, heuteIso } from '../lib/kalender';
import { fachVars } from '../lib/faecher';
import { fokusAktivitaet } from '../lib/fokus';
import { ergebnisText, teileText } from '../lib/mathe/generatoren';
import {
  PROBE_STUFE,
  noteFuer,
  schwaecheJeGruppe,
  vorratReicht,
  waehleProbe,
  type ProbeAufgabe,
  type ProbeGruppe,
} from '../lib/probearbeit';
import { AufgabeView } from '../tasks/AufgabeView';
import { useLernzeit } from '../lib/useLernzeit';
import { sterneFuer, WOCHEN_CHECK_LAENGE } from '../lib/wochencheck';
import { uhrText } from '../lib/lernzeit';
import { Knopf } from '../components/Knopf';
import { VorleseKnopf } from '../components/Vorlesen';
import { aufgabeText } from '../lib/tipps';

type Props = {
  titel: string;
  fach: string;
  gruppen: ProbeGruppe[];
  /** "modul:<id>" oder "arbeit:<id>" – unter diesem Namen wird die Note gespeichert */
  ziel: string;
  profil: Profil;
  onEnde: () => void;
  /** Nur bei einem einzelnen Modul: direkt die Fehler üben */
  onFehlerheft?: () => void;
  /** Grundschule: kürzer, Sterne statt Note */
  wochenCheck?: boolean;
  /** Wissens-Check eines Moduls: Name und Anzahl der Fragen (nur mit wochenCheck) */
  check?: { name: string; laenge: number };
};

/** Frage und Lösung für die Rückschau am Ende – ohne Mischen, damit es eindeutig ist. */
function rueckschau({ aufgabe: a, erzeugt }: ProbeAufgabe): { frage: string; loesung: string } {
  switch (a.typ) {
    case 'komma':
      return { frage: 'Kommas setzen: ' + a.satz.replace(/\(,\)/g, '').replace(/,/g, ''), loesung: a.satz };
    case 'auswahl':
      return { frage: a.frage, loesung: a.optionen[a.richtig] };
    case 'richtigfalsch':
      return { frage: a.aussage, loesung: a.richtig ? 'richtig' : 'falsch' };
    case 'luecke':
      return { frage: a.frage, loesung: a.loesungen[0] };
    case 'zuordnen':
      return { frage: a.frage, loesung: a.paare.map(([l, r]) => `${l} → ${r}`).join('\n') };
    case 'ordnen':
      return { frage: a.frage, loesung: a.teile.join(' ') };
    case 'karteikarte':
      return { frage: a.vorne, loesung: a.hinten };
    case 'generator':
      return erzeugt ? { frage: teileText(erzeugt.frage), loesung: ergebnisText(erzeugt) } : { frage: 'Rechenaufgabe', loesung: '' };
  }
}

export function Probearbeit({ titel, fach, gruppen, ziel, profil, onEnde, onFehlerheft, wochenCheck, check }: Props) {
  const name = check ? check.name : wochenCheck ? 'Wochen-Check' : 'Probearbeit';
  const [versuch, setVersuch] = useState(0);
  // Einmal zusammenstellen und festhalten – sonst würde jedes Neuzeichnen neu mischen
  const [geladen, setAufgaben] = useState<ProbeAufgabe[] | null>(null);
  const aufgaben = geladen ?? [];

  // Zusammenstellen mit Blick auf die letzten 3 Probearbeiten und die bisherigen Fehler
  const zusammenstellen = async () => {
    const modulIds = [...new Set(gruppen.flatMap((g) => g.aufgaben.map((x) => x.modul.id)))];
    const [kuerzlich, antworten] = await Promise.all([letzteProbenAufgaben(profil.id, ziel, 3), antwortenFuerModule(profil.id, modulIds)]);
    setAufgaben(waehleProbe(gruppen, check ? check.laenge : wochenCheck ? WOCHEN_CHECK_LAENGE : undefined, undefined, { kuerzlich, schwach: schwaecheJeGruppe(gruppen, antworten) }));
  };

  useEffect(() => {
    void zusammenstellen();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const [phase, setPhase] = useState<'start' | 'laeuft' | 'ende'>('start');
  const [index, setIndex] = useState(0);
  const [ergebnisse, setErgebnisse] = useState<boolean[]>([]);
  // Was das Kind tatsächlich geantwortet hat – für die Rückschau bei Fehlern
  const [antworten, setAntworten] = useState<(string | undefined)[]>([]);
  const start = useRef(0);
  const [abbrechen, setAbbrechen] = useState(false);
  const [uebersprungen, setUebersprungen] = useState(0);
  // Fertige Auswertung (gerade abgegeben) und frühere Probearbeiten zum Ansehen
  const [auswertung, setAuswertung] = useState<Omit<ProbeErgebnis, 'id'> | null>(null);
  const [frueher, setFrueher] = useState<ProbeErgebnis[]>([]);
  const [alteAnsicht, setAlteAnsicht] = useState<ProbeErgebnis | null>(null);

  useEffect(() => {
    if (phase === 'start') void fruehereProben(profil.id, ziel).then(setFrueher);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, profil.id, ziel]);

  const lernzeit = useLernzeit(profil.id, phase === 'laeuft' ? aufgaben[index]?.modul.id : undefined);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [phase]);

  // Uhr: Zeit seit dem Start der Probearbeit (nur Anzeige)
  const [uhr, setUhr] = useState(() => Date.now());
  useEffect(() => {
    if (phase !== 'laeuft') return;
    const t = setInterval(() => setUhr(Date.now()), 1000);
    return () => clearInterval(t);
  }, [phase]);

  const beantwortet = (ok: boolean, antwort?: string) => {
    lernzeit.gezaehlt(ok);
    const p = aufgaben[index];
    void speichereAntwort(profil.id, p.modul, p.aufgabe, ok);
    fokusAktivitaet(profil.id);
    const neu = [...ergebnisse, ok];
    const neueAntworten = [...antworten, antwort];
    setErgebnisse(neu);
    setAntworten(neueAntworten);
    // Sofort weiter – das Ergebnis gibt es erst am Ende, wie in einer echten Arbeit
    if (index + 1 < aufgaben.length) {
      setIndex(index + 1);
      return;
    }
    abgeben(aufgaben, neu, neueAntworten, uebersprungen);
  };

  /** Abgeben: Auswertung mit jeder Aufgabe bauen und komplett speichern. */
  const abgeben = (liste: ProbeAufgabe[], alle: boolean[], alleAntworten: (string | undefined)[], weg: number) => {
    const r = alle.filter(Boolean).length;
    const zeilen: ProbeZeile[] = liste.map((p, i) => {
      const { frage, loesung } = rueckschau(p);
      return {
        gruppe: p.gruppe,
        frage,
        loesung,
        antwort: alleAntworten[i],
        richtig: !!alle[i],
        ...(p.aufgabe.erklaerung ? { erklaerung: p.aufgabe.erklaerung } : {}),
        ...(p.aufgabe.noten ? { noten: p.aufgabe.noten } : {}),
      };
    });
    const ergebnis: Omit<ProbeErgebnis, 'id'> = {
      profilId: profil.id,
      ziel,
      zeit: Date.now(),
      richtig: r,
      gesamt: liste.length,
      note: noteFuer(r, liste.length),
      aufgaben: liste.map((p) => `${p.modul.id}/${p.aufgabe.id}`),
      titel,
      minuten: Math.max(1, Math.round((Date.now() - start.current) / 60_000)),
      uebersprungen: weg,
      zeilen,
    };
    setAuswertung(ergebnis);
    void speichereProbe(ergebnis);
    setPhase('ende');
  };

  /** „Hatten wir noch nicht“: Die Aufgabe fällt aus dieser Probearbeit heraus und zählt nicht zur Note. */
  const ueberspringen = () => {
    const rest = aufgaben.filter((_, i) => i !== index);
    setAufgaben(rest);
    setUebersprungen((n) => n + 1);
    if (index < rest.length) return;
    if (rest.length === 0) onEnde();
    else abgeben(rest, ergebnisse, antworten, uebersprungen + 1);
  };

  const nochmal = () => {
    lernzeit.neueRunde();
    setVersuch((v) => v + 1);
    setAufgaben(null);
    void zusammenstellen();
    setIndex(0);
    setErgebnisse([]);
    setAntworten([]);
    setUebersprungen(0);
    setAuswertung(null);
    setPhase('start');
  };

  if (geladen === null) return null;

  if (aufgaben.length === 0) {
    return (
      <main className="seite c-seite schmal fach-thema" style={fachVars(fach)}>
        <section className="c-karte c-leer-karte">
          <span className="c-label c-akzent">{name}</span>
          <h1 className="c-ueberschrift-gross">Hier gibt es noch keine Aufgaben für {wochenCheck ? `einen ${name}` : 'eine Probearbeit'}.</h1>
          <div className="c-knoepfe">
            <Knopf type="button" k="pri" onClick={onEnde}>
              Zurück
            </Knopf>
          </div>
        </section>
      </main>
    );
  }

  if (alteAnsicht?.zeilen) {
    const d = new Date(alteAnsicht.zeit);
    return (
      <main className="seite c-seite fach-thema" style={fachVars(fach)}>
        <header className="card hdr c-seiten-kopf">
          <Knopf k="sm nc" onClick={() => setAlteAnsicht(null)}>
            <Icon name="zurueck" groesse={18} />
            Zurück
          </Knopf>
          <div className="t">
            <span className="cap o ell">{name} · {titel}</span>
            <h1 className="ell">{wochenCheck ? `Früherer ${name}` : 'Frühere Probearbeit'}</h1>
          </div>
        </header>
        <ProbeAuswertung
          sterne={wochenCheck ? sterneFuer(alteAnsicht.richtig, alteAnsicht.gesamt) : undefined}
          note={alteAnsicht.note}
          zeilen={alteAnsicht.zeilen}
          minuten={alteAnsicht.minuten}
          uebersprungen={alteAnsicht.uebersprungen}
          datum={`${name} vom ${datumLang(heuteIso(alteAnsicht.zeit))}, ${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')} Uhr`}
        />
      </main>
    );
  }

  if (phase === 'start') {
    const themen = new Set(aufgaben.map((a) => a.gruppe)).size;
    const vorrat = vorratReicht(gruppen);
    return (
      <main className="seite c-seite fach-thema" style={fachVars(fach)}>
        <header className="card hdr c-seiten-kopf">
          <Knopf k="sm nc" onClick={onEnde}>
            <Icon name="zurueck" groesse={18} />
            Zurück
          </Knopf>
          <div className="t">
            <span className="cap o ell">{wochenCheck ? `${name} · Was kannst du schon?` : 'Probearbeit · wie in der Schule'}</span>
            <h1 className="ell">{titel}</h1>
          </div>
        </header>

        <div className="c-probe-start">
          <section className="c-karte c-probe-regeln">
            <span className="c-label">So läuft es</span>
            <ul className="c-spick-liste">
              <li>
                <strong>{aufgaben.length} Aufgaben</strong> aus {themen} {themen === 1 ? 'Thema' : 'Themen'}
              </li>
              <li>{wochenCheck ? 'Ohne Tipps – zeig, was du schon kannst' : 'Wie eine echte Arbeit: keine Tipps, kein Merkzettel'}</li>
              <li>Ob es richtig war, siehst du erst am Ende</li>
              <li>{wochenCheck ? 'Am Ende gibt es Sterne, keine Note' : 'Am Ende gibt es eine Note'}</li>
            </ul>
            {!vorrat.reicht && <p className="c-label-text">Für dieses Thema gibt es erst {vorrat.feste} Aufgaben – {wochenCheck ? 'Checks' : 'Probearbeiten'} können sich deshalb ähneln.</p>}
            <p className="c-text-muted-14">Nimm dir Zeit und lies jede Aufgabe genau. Du kannst nichts kaputt machen!</p>
            <Knopf
              type="button"
              k="pri" className="c-fuss-haupt"
              onClick={() => {
                start.current = Date.now();
                setUhr(Date.now());
                setPhase('laeuft');
              }}
            >
              Los geht's
            </Knopf>
          </section>

          {frueher.length > 0 && (
            <section className="c-karte c-probe-frueher" aria-label={wochenCheck ? 'Frühere Checks' : 'Frühere Probearbeiten'}>
              <span className="c-label">{wochenCheck ? 'Frühere Checks' : 'Frühere Probearbeiten'}</span>
              {frueher.map((p) => (
                <button key={p.id} type="button" className="c-modul" onClick={() => setAlteAnsicht(p)}>
                  {wochenCheck ? (
                    <span className="c-note-klein wc-sterne-klein" aria-label={`${sterneFuer(p.richtig, p.gesamt)} Sterne`}>
                      {'★'.repeat(sterneFuer(p.richtig, p.gesamt))}
                    </span>
                  ) : (
                    <span className={`c-note-klein note-${p.note}`}>{p.note}</span>
                  )}
                  <span className="c-modul-text">
                    <span className="c-modul-titel">{datumLang(heuteIso(p.zeit))}</span>
                    <span className="c-label-text">
                      {p.richtig} von {p.gesamt} richtig
                    </span>
                  </span>
                  <Icon name="pfeil" groesse={18} className="c-muted" />
                </button>
              ))}
            </section>
          )}
        </div>
      </main>
    );
  }

  if (phase === 'laeuft') {
    const p = aufgaben[index];
    return (
      <main className="seite c-runde fach-thema" style={fachVars(fach)}>
        <header className="card hdr rd-kopf">
          <div className="t c-probe-name">
            <div className="cap o ell">{wochenCheck ? name : 'Probearbeit · wie in der Schule'}</div>
            <h1 className="ell">{titel}</h1>
          </div>
          <span className="tag rd-uhr sp" aria-label={`Bisher ${uhrText(uhr - start.current)}`}>
            <Icon name="uhr" groesse={18} className="c-icon-akzent" />
            {uhrText(uhr - start.current)}
          </span>
        </header>
        <div className="c-probe-nummern" aria-label={`Aufgabe ${index + 1} von ${aufgaben.length}`}>
          {aufgaben.map((_, i) => (
            <span key={i} className={'c-probe-nummer' + (i < index ? ' fertig' : i === index ? ' aktuell' : '')} aria-hidden="true">
              {i + 1}
            </span>
          ))}
          <span className="c-label-text">{index} beantwortet</span>
        </div>

        {abbrechen ? (
          <section className="c-karte c-hinweis" role="alertdialog" aria-label={`${name} abbrechen?`}>
            <p>
              <strong>{name} abbrechen?</strong> Dann gibt es {wochenCheck ? 'keine Sterne' : 'keine Note'}. Deine Antworten bis hier zählen trotzdem fürs Üben.
            </p>
            <div className="c-knoepfe">
              <Knopf type="button" k="badb" onClick={onEnde}>
                Ja, abbrechen
              </Knopf>
              <Knopf type="button" k="pri" onClick={() => setAbbrechen(false)} autoFocus>
                Weiterschreiben
              </Knopf>
            </div>
          </section>
        ) : (
          <section className="c-karte c-aufgabe-karte">
            <span className="c-label">
              Aufgabe {index + 1} · {p.gruppe}
            </span>
            {wochenCheck && p.aufgabe.typ !== 'karteikarte' && (
              <div className="gs-vorlesen">
                <VorleseKnopf key={index} text={aufgabeText(p.aufgabe, p.erzeugt)} klein />
              </div>
            )}
            <div key={`${versuch}-${index}-${aufgaben.length}`} className="aufgabe-rahmen">
              <AufgabeView aufgabe={p.aufgabe} stufe={PROBE_STUFE} vorgabe={p.erzeugt} onAntwort={beantwortet} />
            </div>
            <p className="c-klein c-muted c-probe-fuss">{wochenCheck ? `Im ${name}` : 'In der Probearbeit'} gibt es keine Tipps und keine Lösungen – die Auswertung kommt nach der Abgabe.</p>
          </section>
        )}
        {!abbrechen && (
          <footer className="c-runde-fuss">
            <span className="c-fuss-links">
              <Knopf type="button" k="nc" onClick={() => setAbbrechen(true)}>
                Abbrechen
              </Knopf>
              <Knopf type="button" k="nc" onClick={ueberspringen}>
                Hatten wir noch nicht
              </Knopf>
            </span>
          </footer>
        )}
      </main>
    );
  }

  if (!auswertung?.zeilen) return null;
  const fehler = auswertung.gesamt - auswertung.richtig;

  return (
    <main className="seite c-seite fach-thema" style={fachVars(fach)}>
      <header className="card hdr">
        <div className="t">
          <div className="cap o ell">{name} · {titel}</div>
          <h1 className="ell">Abgegeben</h1>
        </div>
      </header>
      <ProbeAuswertung
        sterne={wochenCheck ? sterneFuer(auswertung.richtig, auswertung.gesamt) : undefined}
        note={auswertung.note}
        zeilen={auswertung.zeilen}
        minuten={auswertung.minuten}
        uebersprungen={auswertung.uebersprungen}
        feiern
        fehlerHinweis="Alle falschen Aufgaben stehen jetzt auch im Fehlerheft."
      >
        <footer className="c-runde-fuss">
          <span className="c-fuss-links">
            <Knopf type="button" onClick={onEnde}>
              Fertig
            </Knopf>
            {onFehlerheft && fehler > 0 && (
              <Knopf type="button" onClick={nochmal}>
                {wochenCheck ? 'Noch ein Check' : 'Neue Probearbeit'}
              </Knopf>
            )}
          </span>
          {onFehlerheft && fehler > 0 ? (
            <Knopf type="button" k="pri" className="c-fuss-haupt" onClick={onFehlerheft}>
              Fehler üben
            </Knopf>
          ) : (
            <Knopf type="button" k="pri" className="c-fuss-haupt" onClick={nochmal}>
              {wochenCheck ? 'Noch ein Check' : 'Neue Probearbeit'}
            </Knopf>
          )}
        </footer>
      </ProbeAuswertung>
    </main>
  );
}
