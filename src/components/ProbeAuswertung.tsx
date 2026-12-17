import { useState, type ReactNode } from 'react';
import type { ProbeZeile } from '../lib/db';
import { NOTEN_SCHLUESSEL, NOTEN_TEXT, prozentFuer, wackelt, type ThemaErgebnis } from '../lib/probearbeit';
import { Konfetti } from './Feier';
import { Notenzeile } from './Notenzeile';

type Props = {
  note: number;
  zeilen: ProbeZeile[];
  minuten?: number;
  uebersprungen?: number;
  /** Datum oben anzeigen (bei alten Probearbeiten) */
  datum?: string;
  /** Konfetti nur direkt nach dem Abgeben */
  feiern?: boolean;
  /** Hinweis unter den Fehlern, z. B. „stehen jetzt im Fehlerheft“ */
  fehlerHinweis?: string;
  children?: ReactNode;
};

/** Ergebnis pro Thema aus den Zeilen; die schwächsten zuerst. */
function themenAus(zeilen: ProbeZeile[]): ThemaErgebnis[] {
  const map = new Map<string, ThemaErgebnis>();
  for (const z of zeilen) {
    const t = map.get(z.gruppe) ?? { titel: z.gruppe, richtig: 0, gesamt: 0 };
    t.gesamt++;
    if (z.richtig) t.richtig++;
    map.set(z.gruppe, t);
  }
  return [...map.values()].sort((a, b) => a.richtig / a.gesamt - b.richtig / b.gesamt || b.gesamt - a.gesamt);
}

/** Auswertung einer Probearbeit: Note, Themen, jede Aufgabe mit eigener Antwort und Lösung. */
export function ProbeAuswertung({ note, zeilen, minuten, uebersprungen = 0, datum, feiern, fehlerHinweis, children }: Props) {
  const richtig = zeilen.filter((z) => z.richtig).length;
  const fehler = zeilen.length - richtig;
  // Bei Fehlern zuerst nur die Fehler zeigen – darum geht es beim Nachbesprechen
  const [nurFehler, setNurFehler] = useState(fehler > 0);
  const themen = themenAus(zeilen);
  const wackelig = themen.filter(wackelt);
  const liste = zeilen.map((z, i) => ({ z, i })).filter(({ z }) => !nurFehler || !z.richtig);

  return (
    <>
      {feiern && note <= 2 && <Konfetti />}
      {datum && <p className="probe-datum">{datum}</p>}
      <div className={`note-kreis note-${note}`} aria-label={`Note ${note}`}>
        <span className="note-wort">Note</span>
        <span className="note-zahl">{note}</span>
      </div>
      <h1>
        {richtig} von {zeilen.length} richtig
      </h1>
      <p className="ergebnis-text">
        {prozentFuer(richtig, zeilen.length)} %
        {minuten ? ` · in ${minuten} ${minuten === 1 ? 'Minute' : 'Minuten'}` : ''}
      </p>
      <p className="probe-noten-text">{NOTEN_TEXT[note]}</p>
      {uebersprungen > 0 && (
        <p className="probe-hinweis">
          ⏭ {uebersprungen === 1 ? '1 Aufgabe' : `${uebersprungen} Aufgaben`} übersprungen („Hatten wir noch nicht“) – zählt nicht zur Note.
        </p>
      )}

      <section className="karte probe-themen">
        <h2>{wackelig.length > 0 ? '🎯 Das wackelt noch' : '✅ Alle Themen sitzen'}</h2>
        <ul>
          {themen.map((t) => (
            <li key={t.titel} className={wackelt(t) ? 'wackelt' : 'sitzt'}>
              <span>{t.titel}</span>
              <span className="probe-thema-zahl">
                {t.richtig}/{t.gesamt} {wackelt(t) ? '⚠️' : '✓'}
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section className="probe-falsch">
        <div className="probe-liste-kopf">
          <h2>Alle Aufgaben</h2>
          <div className="probe-filter" role="group" aria-label="Welche Aufgaben anzeigen?">
            <button type="button" className={'knopf klein' + (nurFehler ? ' leise' : ' haupt')} aria-pressed={!nurFehler} onClick={() => setNurFehler(false)}>
              Alle ({zeilen.length})
            </button>
            <button
              type="button"
              className={'knopf klein' + (nurFehler ? ' haupt' : ' leise')}
              aria-pressed={nurFehler}
              onClick={() => setNurFehler(true)}
              disabled={fehler === 0}
            >
              Nur Fehler ({fehler})
            </button>
          </div>
        </div>
        {liste.length === 0 && <p className="probe-hinweis">Keine Fehler – alles richtig! 🎉</p>}
        {liste.map(({ z, i }) => (
          <article key={i} className={'karte probe-falsch-karte ' + (z.richtig ? 'ist-richtig' : 'ist-falsch')}>
            <p className="probe-falsch-thema">
              <span className="probe-zeichen" aria-label={z.richtig ? 'richtig' : 'falsch'}>
                {z.richtig ? '✓' : '✗'}
              </span>{' '}
              Aufgabe {i + 1} · {z.gruppe}
            </p>
            {z.noten && <Notenzeile bild={z.noten} klein />}
            <p className="probe-falsch-frage">{z.frage}</p>
            {z.antwort && (
              <p className={z.richtig ? 'probe-falsch-loesung' : 'probe-falsch-deine'}>
                <span className="probe-falsch-label">Deine Antwort:</span> {z.richtig ? '✓' : '✗'} <strong>{z.antwort}</strong>
              </p>
            )}
            {!z.richtig && z.loesung && (
              <p className="probe-falsch-loesung">
                <span className="probe-falsch-label">Richtig wäre:</span> ✓ <strong>{z.loesung}</strong>
              </p>
            )}
            {!z.richtig && z.erklaerung && <p className="probe-falsch-erklaerung">{z.erklaerung}</p>}
          </article>
        ))}
        {fehler > 0 && fehlerHinweis && <p className="probe-hinweis">{fehlerHinweis}</p>}
      </section>

      {children}

      <p className="probe-schluessel">
        Notenschlüssel: {NOTEN_SCHLUESSEL.slice(0, 5).map(([ab, n]) => `${n} ab ${ab} %`).join(' · ')} · darunter 6. Deine
        Lehrkraft rechnet vielleicht etwas anders.
      </p>
    </>
  );
}
