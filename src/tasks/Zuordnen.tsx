import { useMemo, useState } from 'react';
import type { ZuordnenAufgabe } from '../lib/types';
import { mischenAnders } from '../lib/zufall';
import { Knopf } from '../components/Knopf';

type Props = { aufgabe: ZuordnenAufgabe; onAntwort: (richtig: boolean, antwort?: string) => void };

// Farben, an denen man sieht, was zusammengehört (zusätzlich eine Nummer).
const FARBEN = ['var(--fach-deutsch)', 'var(--accent)', 'var(--fach-musik)', 'var(--fach-mathe)', 'var(--fach-englisch)', 'var(--fach-biologie)'];

export function Zuordnen({ aufgabe, onAntwort }: Props) {
  const rechts = useMemo(() => mischenAnders(aufgabe.paare.map((p) => p[1])), [aufgabe]);
  // zuordnung[i] = Index in `rechts`, der zu links i gehört
  const [zuordnung, setZuordnung] = useState<(number | null)[]>(() => aufgabe.paare.map(() => null));
  const [gewaehlt, setGewaehlt] = useState<number | null>(0);
  const [geprueft, setGeprueft] = useState(false);

  const linksVon = (j: number) => zuordnung.indexOf(j);
  const alleVerbunden = zuordnung.every((z) => z !== null);
  const istRichtig = (i: number) => zuordnung[i] !== null && rechts[zuordnung[i]!] === aufgabe.paare[i][1];

  const tippeLinks = (i: number) => {
    if (geprueft) return;
    if (zuordnung[i] !== null) setZuordnung((z) => z.map((v, k) => (k === i ? null : v)));
    setGewaehlt(i);
  };

  const tippeRechts = (j: number) => {
    if (geprueft) return;
    if (gewaehlt === null) {
      const i = linksVon(j);
      if (i >= 0) {
        setZuordnung((z) => z.map((v, k) => (k === i ? null : v)));
        setGewaehlt(i);
      }
      return;
    }
    const neu = zuordnung.map((v) => (v === j ? null : v));
    neu[gewaehlt] = j;
    setZuordnung(neu);
    const naechster = neu.findIndex((v) => v === null);
    setGewaehlt(naechster >= 0 ? naechster : null);
  };

  const pruefen = () => {
    setGeprueft(true);
    setGewaehlt(null);
    onAntwort(
      aufgabe.paare.every((_, i) => istRichtig(i)),
      aufgabe.paare.map(([l], i) => `${l} → ${zuordnung[i] !== null ? rechts[zuordnung[i]!] : "–"}${istRichtig(i) ? "" : " ✗"}`).join("\n"),
    );
  };

  return (
    <div className="aufgabe">
      <p className="frage">{aufgabe.frage}</p>
      <p className="anweisung">Tippe links etwas an und dann rechts das Passende.</p>
      <div className="zuordnen">
        <div className="zuordnen-spalte">
          {aufgabe.paare.map(([links], i) => {
            const verbunden = zuordnung[i] !== null;
            let k = 'zuordnen-feld';
            if (gewaehlt === i) k += ' gewaehlt';
            if (geprueft) k += istRichtig(i) ? ' richtig' : ' falsch';
            return (
              <button key={i} type="button" className={k} onClick={() => tippeLinks(i)} disabled={geprueft}>
                <span className="zuordnen-nr" style={{ background: verbunden ? FARBEN[i % FARBEN.length] : undefined }}>
                  {i + 1}
                </span>
                <span>{links}</span>
              </button>
            );
          })}
        </div>
        <div className="zuordnen-spalte">
          {rechts.map((text, j) => {
            const i = linksVon(j);
            return (
              <button key={j} type="button" className="zuordnen-feld" onClick={() => tippeRechts(j)} disabled={geprueft}>
                <span
                  className={'zuordnen-nr' + (i < 0 ? ' leer' : '')}
                  style={{ background: i >= 0 ? FARBEN[i % FARBEN.length] : undefined }}
                >
                  {i >= 0 ? i + 1 : ''}
                </span>
                <span>{text}</span>
              </button>
            );
          })}
        </div>
      </div>
      {!geprueft && (
        <Knopf type="button" k="pri" onClick={pruefen} disabled={!alleVerbunden}>
          Prüfen
        </Knopf>
      )}
      {geprueft && aufgabe.paare.some((_, i) => !istRichtig(i)) && (
        <div className="loesung-liste">
          <p>So gehört es zusammen:</p>
          <ul>
            {aufgabe.paare.map(([l, r], i) => (
              <li key={i} className={istRichtig(i) ? '' : 'markiert'}>
                {l} → <strong>{r}</strong>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
