// Startseite: Frage des Tages (zählt nicht für die Serie) und der Einstieg in die Wissens-Leiter.
import { useEffect, useState } from 'react';
import { db, speichereWissen, type Profil, type TagesfrageEintrag } from '../lib/db';
import { istGrundschule } from '../lib/profil';
import { useWissen, wissensPool } from '../lib/useWissen';
import { KATEGORIEN, SPROSSEN, gewusst, tagesFrage } from '../lib/wissen';
import { Icon } from './Icon';
import { Knopf } from './Knopf';
import { VorleseKnopf } from './Vorlesen';
import { WissensAntworten } from './WissensAntworten';

export function WissenKarte({ profil, datum, onLeiter, onDuell, onSchaetzen }: { profil: Profil; datum: string; onLeiter: () => void; onDuell: () => void; onSchaetzen: () => void }) {
  const pool = wissensPool(profil);
  // undefined = lädt noch, null = heute noch nicht beantwortet
  const [eintrag, setEintrag] = useState<TagesfrageEintrag | null | undefined>(undefined);
  const wissen = useWissen(profil.id, eintrag ? 1 : 0);

  useEffect(() => {
    let aktiv = true;
    setEintrag(undefined);
    void db.tagesfragen.get([profil.id, datum]).then((e) => aktiv && setEintrag(e ?? null));
    return () => {
      aktiv = false;
    };
  }, [profil.id, datum]);

  if (eintrag === undefined || !wissen) return null;
  const frage = (eintrag && pool.find((f) => f.id === eintrag.frageId)) || tagesFrage(pool, datum);

  const antworten = async (antwort: string) => {
    const e = { profilId: profil.id, datum, frageId: frage.id, antwort, richtig: antwort === frage.optionen[0] };
    await Promise.all([db.tagesfragen.put(e), speichereWissen(profil.id, frage.id, e.richtig)]);
    setEintrag(e);
  };

  return (
    <section className="ws-start" aria-label="Allgemeinwissen">
      <div className="card ws-tag">
        <div className="row">
          <span className="cap o">Frage des Tages</span>
          <span className="small dim sp">{KATEGORIEN[frage.kat]}</span>
          {istGrundschule(profil) && <VorleseKnopf key={eintrag ? 'fakt' : 'frage'} klein text={eintrag ? `Wusstest du schon? ${frage.fakt}` : `${frage.frage} ${[...frage.optionen].sort().join(', ')}`} />}
        </div>
        <p className="disp ws-tag-frage">{frage.frage}</p>
        <WissensAntworten key={frage.id} optionen={frage.optionen} gewaehlt={eintrag?.antwort ?? null} onWahl={(a) => void antworten(a)} />
        {eintrag && (
          <p className="ws-fakt" aria-live="polite">
            <b className={eintrag.richtig ? 'gut' : ''}>{eintrag.richtig ? 'Richtig!' : `Es ist: ${frage.optionen[0]}.`}</b> {frage.fakt}
          </p>
        )}
      </div>
      <div className="card ws-einstieg">
        <span className="cap">Wissens-Leiter</span>
        <div className="row ws-einstieg-mitte">
          <span className="ws-mini" aria-hidden="true">
            {Array.from({ length: SPROSSEN }, (_, i) => (
              <i key={i} className={i < wissen.rekord ? 'an' : ''} />
            ))}
          </span>
          <div className="col">
            <span className="disp ws-einstieg-titel">{wissen.rekord > 0 ? `Rekord: Sprosse ${wissen.rekord}` : 'Wie hoch kommst du?'}</span>
            <span className="small muted">15 Fragen, 3 Leben, 3 Joker</span>
            <span className="small muted">
              Schon gewusst: {gewusst(pool, wissen.stand)} von {pool.length}
            </span>
          </div>
        </div>
        <Knopf k="wide" onClick={onLeiter}>
          <Icon name="play" groesse={16} />
          Losklettern
        </Knopf>
        <div className="ws-mehr">
          <Knopf k="nc" onClick={onDuell}>
            Duell
          </Knopf>
          <Knopf k="nc" onClick={onSchaetzen}>
            Schätzen
          </Knopf>
        </div>
      </div>
    </section>
  );
}
