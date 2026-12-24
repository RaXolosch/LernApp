import { useState, type ReactNode } from 'react';
import type { ProbeZeile } from '../lib/db';
import { NOTEN_SCHLUESSEL, NOTEN_TEXT, prozentFuer, wackelt, type ThemaErgebnis } from '../lib/probearbeit';
import { Konfetti } from './Feier';
import { Icon } from './Icon';
import { Notenzeile } from './Notenzeile';
import { STERNE_TEXT } from '../lib/wochencheck';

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
  /** Wochen-Check (Grundschule): 1–3 Sterne statt Note, kein Notenschlüssel */
  sterne?: 1 | 2 | 3;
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
export function ProbeAuswertung({ note, zeilen, minuten, uebersprungen = 0, datum, feiern, fehlerHinweis, children, sterne }: Props) {
  const richtig = zeilen.filter((z) => z.richtig).length;
  const fehler = zeilen.length - richtig;
  // Bei Fehlern zuerst nur die Fehler zeigen – darum geht es beim Nachbesprechen
  const [nurFehler, setNurFehler] = useState(fehler > 0);
  const themen = themenAus(zeilen);
  const wackelig = themen.filter(wackelt);
  const liste = zeilen.map((z, i) => ({ z, i })).filter(({ z }) => !nurFehler || !z.richtig);

  return (
    <>
      {feiern && (sterne ? sterne === 3 : note <= 2) && <Konfetti />}
      <div className="c-ergebnis-oben">
        <section className="c-karte c-geschafft-karte" aria-label={sterne ? `${sterne} von 3 Sternen` : `Note ${note}`}>
          <span className="c-label c-akzent">{datum ?? (sterne ? 'Dein Ergebnis' : 'Deine Note')}</span>
          <span className="c-ergebnis-zeile">
            {sterne ? (
              <span className="wc-sterne" aria-hidden="true">
                {[1, 2, 3].map((n) => (
                  <Icon key={n} name="stern" groesse={34} className={n <= sterne ? 'an' : ''} />
                ))}
              </span>
            ) : (
              <span className="c-ergebnis-zahl">{note}</span>
            )}
            <span className="c-muted">
              {richtig} von {zeilen.length} richtig · {prozentFuer(richtig, zeilen.length)} %
              {minuten ? ` · in ${minuten} ${minuten === 1 ? 'Minute' : 'Minuten'}` : ''}
            </span>
          </span>
          <span className="c-runde-segmente" aria-hidden="true">
            {zeilen.map((z, i) => (
              <span key={i} className={z.richtig ? 'gut' : 'schlecht'} />
            ))}
          </span>
          <span className="c-text-muted-14">{sterne ? STERNE_TEXT[sterne] : NOTEN_TEXT[note]}</span>
          {uebersprungen > 0 && (
            <span className="c-label-text">
              {uebersprungen === 1 ? '1 Aufgabe' : `${uebersprungen} Aufgaben`} übersprungen („Hatten wir noch nicht“){sterne ? '.' : ' – zählt nicht zur Note.'}
            </span>
          )}
        </section>

        <section className="c-karte c-probe-themen" aria-label="Themen">
          <span className="c-label">{sterne ? 'Was sitzt, was nicht?' : wackelig.length > 0 ? 'Das wackelt noch' : 'Alle Themen sitzen'}</span>
          {themen.map((t) => {
            const w = t.richtig / t.gesamt;
            // Mit Sternen (Grundschule): sitzt ab 80 %, wackelt ab 50 %, sonst üben
            const stand = w >= 0.8 ? 'sitzt' : w >= 0.5 ? 'wackelt' : 'üben';
            const farbe = !sterne ? (wackelt(t) ? 'var(--danger)' : 'var(--success)') : stand === 'sitzt' ? 'var(--success)' : stand === 'wackelt' ? 'var(--warning)' : 'var(--danger)';
            return (
              <div key={t.titel} className="c-probe-thema">
                <span className="c-zeile-zwischen">
                  <span>{t.titel}</span>
                  <span className="c-regel-zahl" style={{ color: farbe }}>
                    {t.richtig}/{t.gesamt}
                    {sterne && ` · ${stand}`}
                  </span>
                </span>
                <span className="c-balken" aria-hidden="true">
                  <span style={{ width: `${w * 100}%`, background: farbe }} />
                </span>
              </div>
            );
          })}
        </section>
      </div>

      <section className="c-karte c-probe-liste" aria-label="Alle Aufgaben">
        <div className="c-zeile-zwischen">
          <span className="c-label">Alle Aufgaben</span>
          <div className="c-umschalter" role="group" aria-label="Welche Aufgaben anzeigen?">
            <button type="button" className={nurFehler ? '' : 'an'} aria-pressed={!nurFehler} onClick={() => setNurFehler(false)}>
              Alle ({zeilen.length})
            </button>
            <button type="button" className={nurFehler ? 'an' : ''} aria-pressed={nurFehler} onClick={() => setNurFehler(true)} disabled={fehler === 0}>
              Nur Fehler ({fehler})
            </button>
          </div>
        </div>
        {liste.length === 0 && <p className="c-erfolg-zeile">Keine Fehler – alles richtig!</p>}
        {liste.map(({ z, i }) => (
          <article key={i} className={'c-probe-aufgabe ' + (z.richtig ? 'ist-richtig' : 'ist-falsch')}>
            <span className="c-probe-zeichen" aria-label={z.richtig ? 'richtig' : 'falsch'}>
              <Icon name={z.richtig ? 'haken' : 'kreuz'} groesse={18} />
            </span>
            <div className="c-probe-aufgabe-text">
              <span className="c-label-text">
                Aufgabe {i + 1} · {z.gruppe}
              </span>
              {z.noten && <Notenzeile bild={z.noten} klein />}
              <p className="c-probe-frage">{z.frage}</p>
              <dl className="c-antwort-liste">
                {z.antwort && (
                  <>
                    <dt>Deine Antwort</dt>
                    <dd className={z.richtig ? 'c-richtig-text' : 'c-falsch-text'}>{z.antwort}</dd>
                  </>
                )}
                {!z.richtig && z.loesung && (
                  <>
                    <dt>Richtig wäre</dt>
                    <dd className="c-richtig-text c-loesung">{z.loesung}</dd>
                  </>
                )}
              </dl>
              {!z.richtig && z.erklaerung && <p className="c-text-muted-14">{z.erklaerung}</p>}
            </div>
          </article>
        ))}
        {fehler > 0 && fehlerHinweis && (
          <p className="c-hinweis-zeile c-streifen">
            <Icon name="nochmal" groesse={18} className="c-icon-akzent" />
            {fehlerHinweis}
          </p>
        )}
      </section>

      {children}

      {!sterne && <p className="c-klein c-muted">
        Notenschlüssel: {NOTEN_SCHLUESSEL.slice(0, 5).map(([ab, n]) => `${n} ab ${ab} %`).join(' · ')} · darunter 6. Deine Lehrkraft rechnet vielleicht etwas anders.
      </p>}
    </>
  );
}
