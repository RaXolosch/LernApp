import { useEffect, useRef, useState } from 'react';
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

export function Probearbeit({ titel, fach, gruppen, ziel, profil, onEnde, onFehlerheft }: Props) {
  const [versuch, setVersuch] = useState(0);
  // Einmal zusammenstellen und festhalten – sonst würde jedes Neuzeichnen neu mischen
  const [geladen, setAufgaben] = useState<ProbeAufgabe[] | null>(null);
  const aufgaben = geladen ?? [];

  // Zusammenstellen mit Blick auf die letzten 3 Probearbeiten und die bisherigen Fehler
  const zusammenstellen = async () => {
    const modulIds = [...new Set(gruppen.flatMap((g) => g.aufgaben.map((x) => x.modul.id)))];
    const [kuerzlich, antworten] = await Promise.all([letzteProbenAufgaben(profil.id, ziel, 3), antwortenFuerModule(profil.id, modulIds)]);
    setAufgaben(waehleProbe(gruppen, undefined, undefined, { kuerzlich, schwach: schwaecheJeGruppe(gruppen, antworten) }));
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

  const beantwortet = (ok: boolean, antwort?: string) => {
    lernzeit.gezaehlt(ok);
    const p = aufgaben[index];
    void speichereAntwort(profil.id, p.modul, p.aufgabe, ok);
    fokusAktivitaet();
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
      <main className="seite schmal mitte fach-thema ergebnis" style={fachVars(fach)}>
        <h1>Hier gibt es noch keine Aufgaben für eine Probearbeit.</h1>
        <button type="button" className="knopf haupt gross" onClick={onEnde}>
          Zurück
        </button>
      </main>
    );
  }

  if (alteAnsicht?.zeilen) {
    const d = new Date(alteAnsicht.zeit);
    return (
      <main className="seite schmal fach-thema probe-ende" style={fachVars(fach)}>
        <header className="kopf">
          <button type="button" className="knopf klein leise" onClick={() => setAlteAnsicht(null)}>
            ← Zurück
          </button>
        </header>
        <ProbeAuswertung
          note={alteAnsicht.note}
          zeilen={alteAnsicht.zeilen}
          minuten={alteAnsicht.minuten}
          uebersprungen={alteAnsicht.uebersprungen}
          datum={`Probearbeit vom ${datumLang(heuteIso(alteAnsicht.zeit))}, ${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')} Uhr`}
        />
      </main>
    );
  }

  if (phase === 'start') {
    const themen = new Set(aufgaben.map((a) => a.gruppe)).size;
    return (
      <main className="seite schmal fach-thema probe-start" style={fachVars(fach)}>
        <header className="kopf">
          <button type="button" className="knopf klein leise" onClick={onEnde}>
            ← Zurück
          </button>
        </header>
        <p className="probe-icon" aria-hidden="true">📝</p>
        <h1>Probearbeit</h1>
        <p className="probe-titel">{titel}</p>
        <ul className="karte probe-regeln">
          <li>
            <strong>{aufgaben.length} Aufgaben</strong> aus {themen} {themen === 1 ? 'Thema' : 'Themen'}
          </li>
          <li>Wie eine echte Arbeit: keine Tipps, kein Merkzettel</li>
          <li>Ob es richtig war, siehst du erst am Ende</li>
          <li>Am Ende gibt es eine Note 🎓</li>
        </ul>
        {!vorratReicht(gruppen).reicht && (
          <p className="probe-hinweis">
            ℹ️ Für dieses Thema gibt es erst {vorratReicht(gruppen).feste} Aufgaben – Probearbeiten können sich deshalb ähneln.
          </p>
        )}
        <p className="probe-tipp">Nimm dir Zeit und lies jede Aufgabe genau. Du kannst nichts kaputt machen!</p>
        <button
          type="button"
          className="knopf haupt gross probe-los"
          onClick={() => {
            start.current = Date.now();
            setPhase('laeuft');
          }}
        >
          Los geht's
        </button>

        {frueher.length > 0 && (
          <section className="probe-frueher">
            <h2>📜 Frühere Probearbeiten</h2>
            <ul>
              {frueher.map((p) => (
                <li key={p.id}>
                  <button type="button" className="karte probe-frueher-eintrag" onClick={() => setAlteAnsicht(p)}>
                    <span className={`probe-frueher-note note-${p.note}`}>{p.note}</span>
                    <span className="probe-frueher-text">
                      <strong>{datumLang(heuteIso(p.zeit))}</strong>
                      <span>
                        {p.richtig} von {p.gesamt} richtig
                      </span>
                    </span>
                    <span aria-hidden="true">›</span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}
      </main>
    );
  }

  if (phase === 'laeuft') {
    const p = aufgaben[index];
    return (
      <main className="seite fach-thema" style={fachVars(fach)}>
        <header className="kopf runde-kopf">
          <button type="button" className="knopf klein leise" onClick={() => setAbbrechen(true)} aria-label="Probearbeit abbrechen">
            ✕
          </button>
          <div className="punkte-reihe" aria-label={`Aufgabe ${index + 1} von ${aufgaben.length}`}>
            {aufgaben.map((_, i) => (
              <span key={i} className={'punkt' + (i < index ? ' erledigt' : i === index ? ' aktuell' : '')} />
            ))}
          </div>
          <span className="zaehler">
            {index + 1}/{aufgaben.length}
          </span>
        </header>
        <p className="runde-art">📝 Probearbeit · {p.gruppe}</p>

        {abbrechen ? (
          <section className="karte zuruecksetzen-frage" role="alertdialog" aria-label="Probearbeit abbrechen?">
            <p>
              <strong>Probearbeit abbrechen?</strong> Dann gibt es keine Note. Deine Antworten bis hier zählen trotzdem
              fürs Üben.
            </p>
            <div className="knopf-reihe">
              <button type="button" className="knopf gefahr" onClick={onEnde}>
                Ja, abbrechen
              </button>
              <button type="button" className="knopf haupt" onClick={() => setAbbrechen(false)} autoFocus>
                Weiterschreiben
              </button>
            </div>
          </section>
        ) : (
          <div key={`${versuch}-${index}-${aufgaben.length}`} className="aufgabe-rahmen">
            <AufgabeView aufgabe={p.aufgabe} stufe={PROBE_STUFE} vorgabe={p.erzeugt} onAntwort={beantwortet} />
          </div>
        )}
        {!abbrechen && (
          <div className="ueberspringen-zeile">
            <button type="button" className="knopf klein leise" onClick={ueberspringen}>
              ⏭ Hatten wir noch nicht
            </button>
          </div>
        )}
      </main>
    );
  }

  if (!auswertung?.zeilen) return null;
  const fehler = auswertung.gesamt - auswertung.richtig;

  return (
    <main className="seite schmal fach-thema probe-ende" style={fachVars(fach)}>
      <ProbeAuswertung
        note={auswertung.note}
        zeilen={auswertung.zeilen}
        minuten={auswertung.minuten}
        uebersprungen={auswertung.uebersprungen}
        feiern
        fehlerHinweis="Alle falschen Aufgaben stehen jetzt auch im 📕 Fehlerheft."
      >
        <div className="knopf-reihe probe-knoepfe">
          {onFehlerheft && fehler > 0 && (
            <button type="button" className="knopf haupt gross" onClick={onFehlerheft}>
              📕 Fehler üben
            </button>
          )}
          <button type="button" className={'knopf gross' + (onFehlerheft && fehler > 0 ? '' : ' haupt')} onClick={nochmal}>
            Neue Probearbeit
          </button>
          <button type="button" className="knopf gross" onClick={onEnde}>
            Fertig
          </button>
        </div>
      </ProbeAuswertung>
    </main>
  );
}
