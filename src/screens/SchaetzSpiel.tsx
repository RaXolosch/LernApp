// Schätz-Profi: fünf Zahlen schätzen, je näher dran, desto mehr Punkte (0–100). Ein Spiel, keine Note.
import { useEffect, useRef, useState } from 'react';
import { Icon } from '../components/Icon';
import { Knopf } from '../components/Knopf';
import { SchaetzEingabe } from '../components/SchaetzEingabe';
import { SeitenKopf } from '../components/SeitenKopf';
import { VorleseKnopf } from '../components/Vorlesen';
import { useEnterTaste } from '../components/useEnterTaste';
import { db, schaetzRekord, type Profil } from '../lib/db';
import { istGrundschule } from '../lib/profil';
import { SCHAETZ_MAX, SCHAETZ_RUNDE, schaetzFragen, schaetzLob, schaetzPunkte, type SchaetzFrage } from '../lib/schaetzen';
import { useLernzeit } from '../lib/useLernzeit';
import { WISSEN_ID, WISSEN_LERNZEIT_MS } from '../lib/wissen';
import schaetzPool from '../wissen/schaetzen.json';

export function SchaetzSpiel({ profil, onEnde }: { profil: Profil; onEnde: () => void }) {
  const gs = istGrundschule(profil);
  const [fragen, setFragen] = useState(() => schaetzFragen(schaetzPool as SchaetzFrage[], gs, SCHAETZ_RUNDE));
  const [nr, setNr] = useState(0);
  const [zahl, setZahl] = useState<number | null>(null);
  const [punkte, setPunkte] = useState<number[]>([]);
  const [rekord, setRekord] = useState(0);
  const start = useRef(Date.now());
  const { gezaehlt, neueRunde } = useLernzeit(profil.id, WISSEN_ID, WISSEN_LERNZEIT_MS);
  useEnterTaste();
  useEffect(() => {
    void schaetzRekord(profil.id).then(setRekord);
  }, [profil.id]);

  const fertig = nr >= fragen.length;
  const summe = punkte.reduce((s, p) => s + p, 0);

  const schaetzen = (z: number) => {
    const p = schaetzPunkte(fragen[nr].antwort, z);
    const neu = [...punkte, p];
    setZahl(z);
    setPunkte(neu);
    gezaehlt(p >= 60);
    if (neu.length === fragen.length) void db.schaetzspiele.put({ profilId: profil.id, start: start.current, punkte: neu.reduce((s, x) => s + x, 0) });
  };
  const weiter = () => {
    setZahl(null);
    setNr(nr + 1);
    window.scrollTo(0, 0);
  };
  const nochmal = () => {
    neueRunde();
    start.current = Date.now();
    setRekord(Math.max(rekord, summe));
    setFragen(schaetzFragen(schaetzPool as SchaetzFrage[], gs, SCHAETZ_RUNDE));
    setPunkte([]);
    setNr(0);
  };

  const f = fragen[Math.min(nr, fragen.length - 1)];
  return (
    <main className="seite c-seite">
      <SeitenKopf label="Allgemeinwissen" titel="Schätz-Profi" onZurueck={onEnde}>
        <span className="disp sz-summe">
          {summe} <span className="small dim">Punkte</span>
        </span>
      </SeitenKopf>
      {fertig ? (
        <section className="card kurs-fertig" aria-live="polite">
          <span className="disp ws-ende-zahl">{summe}</span>
          <h2>{summe > rekord ? 'Neuer Rekord!' : `${summe} von ${SCHAETZ_MAX} Punkten`}</h2>
          <p>{summe > rekord ? `So gut hast du noch nie geschätzt: ${summe} von ${SCHAETZ_MAX} Punkten.` : `Dein Rekord ist ${rekord}.`}</p>
          <ul className="sz-liste">
            {fragen.map((x, i) => (
              <li key={x.id}>
                <span>{x.frage}</span>
                <b>{punkte[i]}</b>
              </li>
            ))}
          </ul>
          <div className="kurs-knoepfe">
            <Knopf onClick={nochmal}>Noch einmal</Knopf>
            <Knopf k="pri" onClick={onEnde}>
              Fertig
            </Knopf>
          </div>
        </section>
      ) : (
        <>
          <section className="c-karte c-aufgabe-karte">
            <div className="row">
              <span className="cap o">
                Schätzfrage {nr + 1} von {fragen.length}
              </span>
              {gs && <VorleseKnopf key={f.id} klein text={f.frage} />}
            </div>
            <p className="frage">{f.frage}</p>
            {zahl === null ? <SchaetzEingabe key={f.id} einheit={f.einheit} onFertig={schaetzen} /> : <Aufloesung frage={f} schaetzungen={[{ name: 'Du', zahl }]} />}
          </section>
          {zahl !== null && (
            <>
              <section className={'c-karte c-feedback ' + (punkte[nr] >= 60 ? 'gut' : 'halb')} aria-live="polite">
                <div className="c-feedback-links">
                  <span className="c-feedback-titel">
                    <Icon name={punkte[nr] >= 60 ? 'haken' : 'ziel'} />
                    {schaetzLob(punkte[nr])}
                  </span>
                  <span className="c-label-text">+{punkte[nr]} Punkte</span>
                </div>
                <div className="c-feedback-rechts">
                  <span className="cap">Wusstest du schon?</span>
                  <p>{f.fakt}</p>
                  {gs && <VorleseKnopf klein text={f.fakt} />}
                </div>
              </section>
              <div className="kurs-knoepfe">
                <Knopf k="pri" onClick={weiter}>
                  {nr + 1 === fragen.length ? 'Zum Ergebnis' : 'Nächste Frage'}
                </Knopf>
              </div>
            </>
          )}
        </>
      )}
    </main>
  );
}

const zahlText = (n: number) => n.toLocaleString('de-DE', { maximumFractionDigits: 2 }).replace(/\./g, '\u00a0');

/** Balken im Vergleich: die richtige Zahl und die Schätzungen (Balken sind höchstens doppelt so lang wie die Lösung). */
export function Aufloesung({ frage, schaetzungen }: { frage: SchaetzFrage; schaetzungen: { name: string; zahl: number }[] }) {
  const max = Math.min(frage.antwort * 2, Math.max(frage.antwort, ...schaetzungen.map((s) => s.zahl)));
  return (
    <dl className="sz-balken">
      {[{ name: 'Richtig', zahl: frage.antwort }, ...schaetzungen].map((s, i) => (
        <div key={i} className={i === 0 ? 'richtig' : ''}>
          <dt>{s.name}</dt>
          <dd>
            <span className="sz-spur" aria-hidden="true">
              <i style={{ width: `${Math.max(1, Math.min(100, (s.zahl / max) * 100))}%` }} />
            </span>
            <b>
              {zahlText(s.zahl)} {frage.einheit}
            </b>
          </dd>
        </div>
      ))}
    </dl>
  );
}
