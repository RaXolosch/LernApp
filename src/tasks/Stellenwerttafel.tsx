// Schriftlich subtrahieren in der Stellenwerttafel.
// Am Anfang (schritte) wird jede Spalte einzeln geführt: erst die Ziffer, dann die Frage nach dem Übertrag.
// Später füllt das Kind die Tafel allein aus; erst „Prüfen“ zeigt, was stimmt.
import { useEffect, useState } from 'react';
import { Knopf } from '../components/Knopf';
import { findeFehler, spalten, spaltenFrage, STELLEN_KURZ, STELLEN_NAMEN } from '../lib/mathe/tafel';
import { gz3 } from '../lib/mathe/generatoren';

type Props = { a: number; b: number; schritte: boolean; onAntwort: (richtig: boolean, antwort?: string, mitHilfe?: boolean) => void };

export function Stellenwerttafel({ a, b, schritte, onAntwort }: Props) {
  const liste = spalten(a, b);
  const [ziffern, setZiffern] = useState<(number | null)[]>(() => liste.map(() => null));
  const [ueber, setUeber] = useState<boolean[]>(() => liste.map(() => false));
  const [aktiv, setAktiv] = useState(0);
  const [frageUebertrag, setFrageUebertrag] = useState(false);
  const [korrekturen, setKorrekturen] = useState(0);
  const [hinweis, setHinweis] = useState('');
  const [fertig, setFertig] = useState(false);

  const spalte = liste[aktiv];
  const letzte = liste.length - 1;
  const voll = ziffern.every((z) => z !== null);
  const wert = ziffern.reduce<number>((s, z, i) => s + (z ?? 0) * 10 ** i, 0);

  const falscherSchritt = (text: string) => {
    setKorrekturen((n) => n + 1);
    setHinweis(text);
  };

  const ziffer = (z: number) => {
    if (fertig || frageUebertrag) return;
    if (schritte && z !== spalte.ziffer) {
      const start = (spalte.unten ?? 0) + spalte.uebertrag;
      falscherSchritt(`${z} passt nicht. Zähl von ${start} weiter bis ${spalte.oben + 10 * spalte.weiter}.`);
      return;
    }
    setZiffern((alt) => alt.map((x, i) => (i === aktiv ? z : x)));
    setHinweis('');
    if (!schritte) {
      if (aktiv < letzte) setAktiv(aktiv + 1);
    } else if (aktiv < letzte) {
      setFrageUebertrag(true);
    } else {
      setFertig(true);
      // Unterwegs verbessert: richtig, zählt aber wie mit Tipp nur halb
      onAntwort(true, gz3(a - b), korrekturen > 0);
    }
  };

  const uebertragAntwort = (ja: boolean) => {
    if (ja !== !!spalte.weiter) {
      falscherSchritt(
        spalte.weiter
          ? `Doch: Du hast bis ${spalte.oben + 10} gerechnet, nicht bis ${spalte.oben}. Also 1 an.`
          : `Du bist ohne Zehner bis ${spalte.oben} gekommen. Also kein Übertrag.`,
      );
      return;
    }
    setUeber((alt) => alt.map((x, i) => (i === aktiv + 1 ? ja : x)));
    setFrageUebertrag(false);
    setHinweis('');
    setAktiv(aktiv + 1);
  };

  const pruefen = () => {
    if (fertig || !voll) return;
    setFertig(true);
    onAntwort(wert === a - b, gz3(wert));
  };

  // Ziffern auch über die Tastatur
  useEffect(() => {
    const taste = (e: KeyboardEvent) => {
      if (!/^\d$/.test(e.key) || e.repeat || e.ctrlKey || e.altKey || e.metaKey) return;
      if ((e.target as HTMLElement | null)?.closest?.('input, textarea, select')) return;
      ziffer(Number(e.key));
    };
    window.addEventListener('keydown', taste);
    return () => window.removeEventListener('keydown', taste);
  });

  const vonLinks = [...liste].reverse();
  const fehler = fertig && !schritte ? findeFehler(a, b, wert) : null;
  const art = (s: number) => (!fertig ? (s === aktiv ? ' aktiv' : '') : ziffern[s] === liste[s].ziffer ? ' gut' : ' schlecht');

  return (
    <div className="swt">
      <div className="swt-tafel" role="group" aria-label={`${a} minus ${b}`} style={{ gridTemplateColumns: `28px repeat(${liste.length}, minmax(44px, 58px))` }}>
        <span />
        {vonLinks.map((s) => (
          <abbr key={s.stelle} className={'swt-kopf' + (!fertig && s.stelle === aktiv ? ' aktiv' : '')} title={STELLEN_NAMEN[s.stelle]}>
            {STELLEN_KURZ[s.stelle]}
          </abbr>
        ))}
        <span />
        {vonLinks.map((s) => (
          <span key={s.stelle} className="swt-ziffer">{s.oben}</span>
        ))}
        <span className="swt-ziffer swt-minus">−</span>
        {vonLinks.map((s) => (
          <span key={s.stelle} className="swt-ziffer">{s.unten ?? ''}</span>
        ))}
        <span />
        {vonLinks.map((s) => {
          if (s.stelle === 0) return <span key={0} />;
          // Nur bei falschem Ergebnis zeigen, wo ein Übertrag fehlt oder zu viel ist
          const falsch = !!fehler && ueber[s.stelle] !== !!s.uebertrag;
          return (
            <button
              key={s.stelle}
              type="button"
              className={'swt-uebertrag' + (ueber[s.stelle] ? ' an' : '') + (falsch ? (s.uebertrag ? ' fehlt' : ' zuviel') : '')}
              aria-pressed={ueber[s.stelle]}
              aria-label={`Übertrag bei den ${STELLEN_NAMEN[s.stelle]}n`}
              disabled={fertig || schritte}
              onClick={() => setUeber((alt) => alt.map((x, i) => (i === s.stelle ? !x : x)))}
            >
              <span>{ueber[s.stelle] || (falsch && s.uebertrag) ? '1' : ''}</span>
            </button>
          );
        })}
        <span className="swt-strich" />
        <span />
        {vonLinks.map((s) => (
          <button
            key={s.stelle}
            type="button"
            className={'swt-feld' + art(s.stelle)}
            aria-label={`${STELLEN_NAMEN[s.stelle]}: ${ziffern[s.stelle] ?? 'leer'}`}
            disabled={fertig || schritte}
            onClick={() => setAktiv(s.stelle)}
          >
            {ziffern[s.stelle] ?? ''}
          </button>
        ))}
      </div>

      {!fertig && (
        <div className="swt-seite">
          <p className="swt-frage" aria-live="polite">
            <strong>{STELLEN_NAMEN[aktiv]}:</strong>{' '}
            {!schritte ? 'Ziffer antippen. Übertrag? Tippe auf das kleine Kästchen.' : frageUebertrag ? 'Musst du einen Übertrag aufschreiben?' : spaltenFrage(spalte)}
          </p>
          {frageUebertrag ? (
            <div className="swt-wahl">
              <Knopf k="nc" onClick={() => uebertragAntwort(true)}>
                Ja, 1 an
              </Knopf>
              <Knopf k="nc" onClick={() => uebertragAntwort(false)}>
                Nein
              </Knopf>
            </div>
          ) : (
            <div className="swt-tasten" role="group" aria-label="Ziffern">
              {[1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map((z) => (
                <Knopf key={z} k="nc" className="swt-taste" onClick={() => ziffer(z)}>
                  {z}
                </Knopf>
              ))}
            </div>
          )}
          {hinweis && <p className="swt-hinweis" role="status">{hinweis}</p>}
          {!schritte && (
            <Knopf k="pri" disabled={!voll} onClick={pruefen}>
              Prüfen
            </Knopf>
          )}
        </div>
      )}
      {fehler && <p className="swt-hinweis">{fehler.text}</p>}
      {fertig && schritte && korrekturen > 0 && <p className="swt-hinweis">Geschafft! {korrekturen === 1 ? 'Einmal' : `${korrekturen}-mal`} hast du unterwegs verbessert – das übst du noch.</p>}
    </div>
  );
}
