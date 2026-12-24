// Wissens-Leiter: 15 Sprossen, immer schwerer, 3 Leben und 3 Joker. Nach jeder Antwort ein „Wusstest du schon?“.
import { useEffect, useRef, useState } from 'react';
import { Icon, type IconName } from '../components/Icon';
import { Knopf } from '../components/Knopf';
import { SeitenKopf } from '../components/SeitenKopf';
import { VorleseKnopf } from '../components/Vorlesen';
import { WissensAntworten } from '../components/WissensAntworten';
import { useEnterTaste } from '../components/useEnterTaste';
import { db, speichereWissen, type Profil } from '../lib/db';
import { tagIso } from '../lib/lernzeit';
import { istGrundschule } from '../lib/profil';
import { useLernzeit } from '../lib/useLernzeit';
import { ladeWissen, wissensPool, type WissenStand } from '../lib/useWissen';
import { KATEGORIEN, LEBEN, NEUES_SPIEL, SPROSSEN, WISSEN_ID, WISSEN_LERNZEIT_MS, antworte, gewusst, halbiere, nachAntwort, schwereFuer, tagesFrage, vorbei, waehleFrage, type Joker, type WissensFrage } from '../lib/wissen';

const JOKER: { id: Joker; text: string; hilfe: string; icon?: IconName }[] = [
  { id: 'halb', text: '50:50', hilfe: 'Zwei falsche Antworten verschwinden' },
  { id: 'tipp', text: 'Tipp', hilfe: 'Zeigt einen Hinweis', icon: 'tipp' },
  { id: 'weiter', text: 'Andere Frage', hilfe: 'Tauscht die Frage aus', icon: 'nochmal' },
];

export function WissensLeiter({ profil, onEnde }: { profil: Profil; onEnde: () => void }) {
  const [wissen, setWissen] = useState<WissenStand | null>(null);
  useEffect(() => {
    void ladeWissen(profil.id).then(setWissen);
  }, [profil.id]);
  return wissen && <Spielfeld profil={profil} wissen={wissen} onEnde={onEnde} />;
}

function Spielfeld({ profil, wissen, onEnde }: { profil: Profil; wissen: WissenStand; onEnde: () => void }) {
  const pool = wissensPool(profil);
  const stand = useRef(new Map(wissen.stand));
  const start = useRef(Date.now());
  // Die Frage des Tages kommt heute nicht auch noch in der Leiter vor
  const benutzt = useRef(new Set([tagesFrage(pool, tagIso(start.current)).id]));
  const ziehe = (sprosse: number, letzteKat?: string): WissensFrage => {
    const f = waehleFrage(pool, stand.current, schwereFuer(sprosse), benutzt.current, letzteKat, Date.now()) ?? pool[0];
    benutzt.current.add(f.id);
    return f;
  };
  const [spiel, setSpiel] = useState(NEUES_SPIEL);
  const [frage, setFrage] = useState(() => ziehe(1));
  const [gewaehlt, setGewaehlt] = useState<string | null>(null);
  const [weg, setWeg] = useState<number[]>([]);
  const [tipp, setTipp] = useState(false);
  const [fertig, setFertig] = useState(false);
  const [rekord, setRekord] = useState(wissen.rekord);
  const { gezaehlt, neueRunde } = useLernzeit(profil.id, WISSEN_ID, WISSEN_LERNZEIT_MS);
  useEnterTaste();

  const richtig = gewaehlt === frage.optionen[0];
  const sprosse = Math.min(SPROSSEN, spiel.geschafft + (gewaehlt !== null && richtig ? 0 : 1));

  const waehlen = (antwort: string) => {
    const ok = antwort === frage.optionen[0];
    const neu = antworte(spiel, ok);
    setGewaehlt(antwort);
    setSpiel(neu);
    gezaehlt(ok);
    // Mit Tipp oder 50:50 ist die Frage noch nicht sicher gewusst: Sie kommt an einem anderen Tag wieder
    const allein = ok && !tipp && weg.length === 0;
    stand.current.set(frage.id, nachAntwort(stand.current.get(frage.id), allein, Date.now()));
    void speichereWissen(profil.id, frage.id, allein);
    if (ok) void db.leitern.put({ profilId: profil.id, start: start.current, geschafft: neu.geschafft });
  };

  const neueFrage = (nr: number, letzteKat: string) => {
    setFrage(ziehe(nr, letzteKat));
    setGewaehlt(null);
    setWeg([]);
    setTipp(false);
  };

  const joker = (id: Joker) => {
    setSpiel({ ...spiel, benutzt: [...spiel.benutzt, id] });
    if (id === 'halb') setWeg(halbiere(frage));
    else if (id === 'tipp') setTipp(true);
    else neueFrage(spiel.geschafft + 1, frage.kat);
  };

  const weiter = () => {
    window.scrollTo(0, 0);
    if (vorbei(spiel)) setFertig(true);
    else neueFrage(spiel.geschafft + 1, frage.kat);
  };

  const nochmal = () => {
    neueRunde();
    start.current = Date.now();
    setRekord(Math.max(rekord, spiel.geschafft));
    setSpiel(NEUES_SPIEL);
    setFertig(false);
    neueFrage(1, frage.kat);
  };

  const leiter = (
    <ol className="ws-leiter" aria-label={`Sprosse ${spiel.geschafft} von ${SPROSSEN} geschafft`}>
      {Array.from({ length: SPROSSEN }, (_, i) => SPROSSEN - i).map((n) => (
        <li key={n} className={(n <= spiel.geschafft ? 'an' : n === sprosse && !fertig ? 'jetzt' : '') + (n % 5 === 0 ? ' stufe' : '')} aria-hidden="true">
          <b>{n}</b>
          {n === rekord && <Icon name="stern" groesse={13} />}
        </li>
      ))}
    </ol>
  );

  return (
    <main className="seite c-seite ws-seite">
      <SeitenKopf label="Allgemeinwissen" titel="Wissens-Leiter" onZurueck={onEnde}>
        <span className="ws-leben" role="img" aria-label={`Noch ${spiel.leben} von ${LEBEN} Leben`}>
          {Array.from({ length: LEBEN }, (_, i) => (
            <svg key={i} viewBox="0 0 24 24" width="24" height="24" className={i < spiel.leben ? 'an' : ''}>
              <path d="M12 21C5 15.500 2.500 12 2.500 8.300A5 5 0 0 1 12 6a5 5 0 0 1 9.500 2.300C21.500 12 19 15.500 12 21z" />
            </svg>
          ))}
        </span>
      </SeitenKopf>

      <div className="ws-feld">
        {leiter}
        {fertig ? (
          <section className="card kurs-fertig" aria-live="polite">
            <span className="disp ws-ende-zahl">{spiel.geschafft}</span>
            <h2>{spiel.geschafft >= SPROSSEN ? 'Ganz oben angekommen!' : spiel.geschafft > rekord ? 'Neuer Rekord!' : `Sprosse ${spiel.geschafft} von ${SPROSSEN}`}</h2>
            <p>
              {spiel.geschafft >= SPROSSEN
                ? 'Alle 15 Sprossen geschafft. Stark!'
                : spiel.geschafft > rekord
                  ? `So hoch warst du noch nie: Sprosse ${spiel.geschafft} von ${SPROSSEN}.`
                  : rekord > 0
                    ? `Dein Rekord ist Sprosse ${rekord}.`
                    : 'Diesmal war es knifflig. Gleich noch einmal?'}
            </p>
            <p className="muted">
              Schon gewusst: {gewusst(pool, stand.current)} von {pool.length} Fragen. Was falsch war, kommt an einem anderen Tag wieder.
            </p>
            <p className="small dim">Die Leiter zählt bis zu 5 Minuten am Tag für dein Tagesziel.</p>
            <div className="kurs-knoepfe">
              <Knopf onClick={nochmal}>Noch einmal</Knopf>
              <Knopf k="pri" onClick={onEnde}>
                Fertig
              </Knopf>
            </div>
          </section>
        ) : (
          <div className="ws-spiel">
            <section className="c-karte c-aufgabe-karte">
              <div className="row">
                <span className="cap o">Sprosse {sprosse}</span>
                <span className="small dim sp">{KATEGORIEN[frage.kat]}</span>
                {istGrundschule(profil) && <VorleseKnopf key={frage.id} klein text={`${frage.frage} ${frage.optionen.filter((_, i) => !weg.includes(i)).sort().join(', ')}`} />}
              </div>
              <p className="frage">{frage.frage}</p>
              {tipp && gewaehlt === null && (
                <p className="ws-tipp">
                  <Icon name="tipp" groesse={18} />
                  {frage.tipp}
                </p>
              )}
              <WissensAntworten key={frage.id} optionen={frage.optionen} gewaehlt={gewaehlt} weg={weg} onWahl={waehlen} />
            </section>

            {gewaehlt === null ? (
              <div className="ws-joker" role="group" aria-label="Joker">
                <span className="cap">Joker</span>
                {JOKER.map((j) => (
                  <Knopf key={j.id} k="nc" disabled={spiel.benutzt.includes(j.id)} onClick={() => joker(j.id)} aria-label={`Joker ${j.text}: ${j.hilfe}`}>
                    {j.icon && <Icon name={j.icon} groesse={18} />}
                    {j.text}
                  </Knopf>
                ))}
              </div>
            ) : (
              <>
                <section className={'c-karte c-feedback ' + (richtig ? 'gut' : 'halb')} aria-live="polite">
                  <div className="c-feedback-links">
                    <span className="c-feedback-titel">
                      <Icon name={richtig ? 'haken' : 'auge'} />
                      {richtig ? 'Richtig!' : 'Leider nicht'}
                    </span>
                  </div>
                  <div className="c-feedback-rechts">
                    <span className="cap">Wusstest du schon?</span>
                    <p>{frage.fakt}</p>
                    {istGrundschule(profil) && <VorleseKnopf klein text={frage.fakt} />}
                  </div>
                </section>
                <div className="kurs-knoepfe">
                  <Knopf k="pri" onClick={weiter}>
                    {vorbei(spiel) ? 'Zum Ergebnis' : richtig ? 'Weiter nach oben' : 'Neuer Versuch'}
                  </Knopf>
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </main>
  );
}
