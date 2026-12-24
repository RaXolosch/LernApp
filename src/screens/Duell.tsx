// Duell: zwei spielen abwechselnd auf einem Gerät. Jeder bekommt fünf Fragen auf seiner Stufe, am Ende eine gemeinsame Schätzfrage.
// Zählt nicht als Lernzeit. Fragen und Siege werden für Profile gespeichert, für einen Gast nicht.
import { useEffect, useRef, useState } from 'react';
import { Icon } from '../components/Icon';
import { Knopf } from '../components/Knopf';
import { SchaetzEingabe } from '../components/SchaetzEingabe';
import { SeitenKopf } from '../components/SeitenKopf';
import { VorleseKnopf } from '../components/Vorlesen';
import { WissensAntworten } from '../components/WissensAntworten';
import { useEnterTaste } from '../components/useEnterTaste';
import { db, speichereWissen, wissenStand, type Profil } from '../lib/db';
import { istGrundschule } from '../lib/profil';
import { DUELL_SCHWER, FINALE_PUNKTE, amZug, finale, schaetzFragen, type Punkte, type SchaetzFrage } from '../lib/schaetzen';
import { wissensPool, wissensPoolFuer } from '../lib/useWissen';
import { KATEGORIEN, waehleFrage, type FragenStand, type WissensFrage } from '../lib/wissen';
import schaetzPool from '../wissen/schaetzen.json';
import { Aufloesung } from './SchaetzSpiel';

type Spieler = { name: string; avatar: string; grundschule: boolean; pool: WissensFrage[]; stand: Map<string, FragenStand>; profilId?: number };

export function Duell({ profil, onEnde }: { profil: Profil; onEnde: () => void }) {
  const [andere, setAndere] = useState<Profil[]>([]);
  const [spieler, setSpieler] = useState<[Spieler, Spieler] | null>(null);
  useEffect(() => {
    void db.profile.toArray().then((alle) => setAndere(alle.filter((p) => p.id !== profil.id)));
  }, [profil.id]);

  const ausProfil = async (p: Profil): Promise<Spieler> => ({ name: p.name, avatar: p.avatar, grundschule: istGrundschule(p), pool: wissensPool(p), stand: await wissenStand(p.id), profilId: p.id });
  const gast = (grundschule: boolean): Spieler => ({ name: 'Gast', avatar: '🎮', grundschule, pool: wissensPoolFuer(grundschule), stand: new Map() });
  const los = async (gegner: Spieler | Promise<Spieler>) => setSpieler([await ausProfil(profil), await gegner]);

  if (spieler) return <Spiel key={spieler[0].stand.size} spieler={spieler} onEnde={onEnde} />;
  return (
    <main className="seite c-seite">
      <SeitenKopf label="Allgemeinwissen" titel="Duell" onZurueck={onEnde} />
      <section className="card dl-wahl">
        <h2>Gegen wen spielst du?</h2>
        <div className="dl-gegner">
          {andere.map((p) => (
            <Knopf key={p.id} k="wide" onClick={() => void los(ausProfil(p))}>
              <span aria-hidden="true">{p.avatar}</span> {p.name}
            </Knopf>
          ))}
          <Knopf k="nc wide" onClick={() => void los(gast(true))}>
            Gast, Klasse 1 bis 4
          </Knopf>
          <Knopf k="nc wide" onClick={() => void los(gast(false))}>
            Gast, ab Klasse 5
          </Knopf>
        </div>
        <ul className="dl-regeln">
          <li>Ihr seid abwechselnd dran und gebt das iPad weiter.</li>
          <li>Jeder bekommt {DUELL_SCHWER.length} Fragen, die zu seiner Klasse passen. Richtig = 1 Punkt.</li>
          <li>Zum Schluss schätzt ihr beide dieselbe Zahl. Wer näher dran ist, bekommt {FINALE_PUNKTE} Punkte.</li>
        </ul>
        <p className="small dim">Das Duell zählt nicht als Lernzeit.</p>
      </section>
    </main>
  );
}

const ZUEGE = DUELL_SCHWER.length * 2;

function Spiel({ spieler, onEnde }: { spieler: [Spieler, Spieler]; onEnde: () => void }) {
  const start = useRef(Date.now());
  const benutzt = useRef<[Set<string>, Set<string>]>([new Set(), new Set()]);
  const ziehe = (zug: number, letzteKat?: string): WissensFrage => {
    const s = amZug(zug);
    const { pool, stand } = spieler[s];
    // Beide sollen nie dieselbe Frage bekommen – der andere hat die Antwort ja gerade gesehen
    const weg = new Set([...benutzt.current[0], ...benutzt.current[1]]);
    const f = waehleFrage(pool, stand, DUELL_SCHWER[Math.floor(zug / 2)], weg, letzteKat, Date.now()) ?? pool[0];
    benutzt.current[s].add(f.id);
    return f;
  };
  const [zug, setZug] = useState(0);
  const [frage, setFrage] = useState(() => ziehe(0));
  const [gewaehlt, setGewaehlt] = useState<string | null>(null);
  const [punkte, setPunkte] = useState<Punkte>([0, 0]);
  const [schaetz] = useState(() => schaetzFragen(schaetzPool as SchaetzFrage[], spieler.some((s) => s.grundschule), 1)[0]);
  const [zahlen, setZahlen] = useState<number[]>([]);
  const [bereit, setBereit] = useState(false);
  const [ende, setEnde] = useState(false);
  useEnterTaste();

  const imFinale = zug >= ZUEGE;
  const dran = imFinale ? (Math.min(zahlen.length, 1) as 0 | 1) : amZug(zug);
  const wer = spieler[dran];
  const naechster = zug + 1 < ZUEGE ? spieler[amZug(zug + 1)] : null;

  const antworten = (a: string) => {
    const ok = a === frage.optionen[0];
    setGewaehlt(a);
    if (ok) setPunkte(dran === 0 ? [punkte[0] + 1, punkte[1]] : [punkte[0], punkte[1] + 1]);
    if (wer.profilId !== undefined) void speichereWissen(wer.profilId, frage.id, ok);
  };
  const weiter = () => {
    window.scrollTo(0, 0);
    if (naechster) setFrage(ziehe(zug + 1, frage.kat));
    setGewaehlt(null);
    setZug(zug + 1);
  };
  const schaetzen = (z: number) => {
    const neu = [...zahlen, z];
    setZahlen(neu);
    setBereit(false);
    if (neu.length < 2) return;
    const [a, b] = finale(schaetz.antwort, neu[0], neu[1]);
    const p: Punkte = [punkte[0] + a, punkte[1] + b];
    setPunkte(p);
    spieler.forEach((s, i) => {
      if (s.profilId === undefined) return;
      void db.duelle.put({ profilId: s.profilId, start: start.current, gegner: spieler[1 - i].name, punkte: p[i], gegnerPunkte: p[1 - i], gewonnen: p[i] > p[1 - i] });
    });
  };

  const sieger = punkte[0] === punkte[1] ? null : spieler[punkte[0] > punkte[1] ? 0 : 1];
  const name = (s: Spieler) => (
    <>
      <span aria-hidden="true">{s.avatar}</span> {s.name}
    </>
  );

  return (
    <main className="seite c-seite">
      <SeitenKopf label="Allgemeinwissen" titel="Duell" onZurueck={onEnde} />
      <div className="dl-stand" role="group" aria-label={`Punkte: ${spieler[0].name} ${punkte[0]}, ${spieler[1].name} ${punkte[1]}`}>
        {spieler.map((s, i) => (
          <div key={i} className={`card dl-spieler s${i}` + (!ende && zahlen.length < 2 && dran === i ? ' dran' : '')}>
            <span className="disp ell">{name(s)}</span>
            <b className="disp">{punkte[i]}</b>
          </div>
        ))}
      </div>

      {ende ? (
        <section className="card kurs-fertig" aria-live="polite">
          <h2>{sieger ? `${sieger.name} gewinnt!` : 'Unentschieden!'}</h2>
          <span className="disp ws-ende-zahl">
            {punkte[0]} : {punkte[1]}
          </span>
          <p>{sieger ? 'Stark gespielt, ihr beiden!' : 'Ihr seid genau gleich gut.'}</p>
          <Knopf k="pri" onClick={onEnde}>
            Fertig
          </Knopf>
        </section>
      ) : imFinale ? (
        <section className="c-karte c-aufgabe-karte">
          <div className="row">
            <span className="cap o">Schätz-Finale · {FINALE_PUNKTE} Punkte</span>
          </div>
          {zahlen.length === 2 ? (
            <>
              <p className="frage">{schaetz.frage}</p>
              <Aufloesung frage={schaetz} schaetzungen={spieler.map((s, i) => ({ name: s.name, zahl: zahlen[i] }))} />
              <p className="ws-fakt">{schaetz.fakt}</p>
              <Knopf k="pri" onClick={() => setEnde(true)}>
                Zum Ergebnis
              </Knopf>
            </>
          ) : !bereit ? (
            <div className="dl-uebergabe">
              <p className="frage">{name(wer)} ist dran</p>
              <p className="muted">Der andere schaut bitte weg!</p>
              <Knopf k="pri" onClick={() => setBereit(true)}>
                Ich bin {wer.name}
              </Knopf>
            </div>
          ) : (
            <>
              <p className="frage">{schaetz.frage}</p>
              <SchaetzEingabe key={zahlen.length} einheit={schaetz.einheit} onFertig={schaetzen} />
            </>
          )}
        </section>
      ) : (
        <>
          <section className="c-karte c-aufgabe-karte">
            <div className="row">
              <span className="cap o">
                {wer.name} · Frage {Math.floor(zug / 2) + 1} von {DUELL_SCHWER.length}
              </span>
              <span className="small dim sp">{KATEGORIEN[frage.kat]}</span>
              {wer.grundschule && <VorleseKnopf key={frage.id} klein text={`${frage.frage} ${[...frage.optionen].sort().join(', ')}`} />}
            </div>
            <p className="frage">{frage.frage}</p>
            <WissensAntworten key={frage.id} optionen={frage.optionen} gewaehlt={gewaehlt} onWahl={antworten} />
          </section>
          {gewaehlt !== null && (
            <>
              <section className={'c-karte c-feedback ' + (gewaehlt === frage.optionen[0] ? 'gut' : 'halb')} aria-live="polite">
                <div className="c-feedback-links">
                  <span className="c-feedback-titel">
                    <Icon name={gewaehlt === frage.optionen[0] ? 'haken' : 'auge'} />
                    {gewaehlt === frage.optionen[0] ? 'Richtig!' : 'Leider nicht'}
                  </span>
                </div>
                <div className="c-feedback-rechts">
                  <span className="cap">Wusstest du schon?</span>
                  <p>{frage.fakt}</p>
                </div>
              </section>
              <div className="kurs-knoepfe">
                <Knopf k="pri" onClick={weiter}>
                  {!naechster ? 'Zum Schätz-Finale' : naechster === wer ? 'Nächste Frage' : `Weiter: ${naechster.name} ist dran`}
                </Knopf>
              </div>
            </>
          )}
        </>
      )}
    </main>
  );
}
