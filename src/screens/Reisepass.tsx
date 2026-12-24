// Startseite eines Kurses (z. B. USA) als Reisepass: Kapitel mit Stempeln, darunter die Lektionen des gewählten Kapitels.
import { useEffect, useRef, useState } from 'react';
import { Icon } from '../components/Icon';
import { Knopf } from '../components/Knopf';
import { KursBild } from '../components/KursBild';
import { SeitenKopf } from '../components/SeitenKopf';
import { Stempel } from '../components/Stempel';
import { sichtbar } from '../lib/ausgeblendet';
import { sichtbareModule } from '../lib/content';
import { letzteProbe, type Profil } from '../lib/db';
import { fachVars } from '../lib/faecher';
import { gelerntAm, kapitelFuer, kapitelGeschafft, kapitelModule, lektionen, lektionOffen, naechsteLektion, type Kurs } from '../lib/lektionen';
import { sterneFuer } from '../lib/wochencheck';

type Props = {
  kurs: Kurs;
  /** Modul, dessen Kapitel zuerst aufgeklappt ist */
  modulId?: string;
  profil: Profil;
  onLektion: (modulId: string, regelId: string) => void;
  onUeben: (modulId: string) => void;
  onQuiz: (modulId: string) => void;
  onKarte: () => void;
  onZurueck: () => void;
};

export function Reisepass({ kurs, modulId, profil, onLektion, onUeben, onQuiz, onKarte, onZurueck }: Props) {
  const module = kapitelModule(kurs, sichtbareModule());
  const kapitel = kapitelFuer(kurs, profil.klasse);
  const naechste = naechsteLektion(kurs, module);
  const [gewaehlt, setGewaehlt] = useState(() => (module.find((m) => m.id === modulId) ?? naechste?.modul ?? module[0])?.id);
  const liste = useRef<HTMLElement>(null);
  const [sterne, setSterne] = useState<Record<string, number>>({});
  const stempel = module.filter(kapitelGeschafft).length;
  const modul = module.find((m) => m.id === gewaehlt);

  useEffect(() => {
    void Promise.all(module.map(async (m) => [m.id, await letzteProbe(profil.id, `check:${m.id}`)] as const)).then((liste) =>
      setSterne(Object.fromEntries(liste.flatMap(([id, p]) => (p ? [[id, sterneFuer(p.richtig, p.gesamt)]] : [])))),
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profil.id]);

  // Die Lektionen stehen unter den Kapiteln, oft außerhalb des Bildschirms: nach dem Antippen dorthin rollen
  const waehle = (id: string) => {
    setGewaehlt(id);
    const ruhig = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    requestAnimationFrame(() => liste.current?.scrollIntoView({ behavior: ruhig ? 'auto' : 'smooth', block: 'nearest' }));
  };

  return (
    <main className="seite c-seite fach-thema kurs-pass" style={fachVars(kurs.fach)}>
      <SeitenKopf label="Reisepass" titel={kurs.titel} onZurueck={onZurueck}>
        <span className="tag o">
          {stempel} von {kapitel.length} Stempeln
        </span>
        {kurs.fach === 'USA' && (
          <Knopf k="sm" onClick={onKarte}>
            Staaten-Karte
          </Knopf>
        )}
      </SeitenKopf>

      {naechste && (
        <section className="card hot kurs-naechste">
          <div>
            <span className="cap o">Als Nächstes entdecken</span>
            <h2>{naechste.regel.titel}</h2>
            <p className="muted">
              {naechste.modul.titel} · {naechste.regel.karten!.length} Karten, dann ein paar Fragen
            </p>
          </div>
          <Knopf k="pri" onClick={() => onLektion(naechste.modul.id, naechste.regel.id)}>
            Los geht’s
          </Knopf>
        </section>
      )}

      <div className="kurs-raster">
        {kapitel.map((k) => {
          const m = module.find((x) => x.kapitel === k.nr);
          const l = m ? lektionen(m) : [];
          const fertig = m ? kapitelGeschafft(m) : false;
          return (
            <Knopf key={k.nr} k={'tile' + (m && m.id === gewaehlt ? ' sel' : '')} className="kurs-kapitel" disabled={!m} aria-pressed={m ? m.id === gewaehlt : undefined} onClick={() => m && waehle(m.id)}>
              {m && fertig ? <Stempel modul={m} /> : <KursBild name={k.bild} />}
              <span className="kurs-kapitel-titel">
                {k.titel.startsWith('Bonus') ? k.titel : `${k.nr}. ${k.titel}`}
              </span>
              <span className="small">{!m ? 'kommt bald' : fertig ? 'Geschafft' : `${l.filter((r) => gelerntAm(m.id, r.id) !== undefined).length} von ${l.length} Lektionen`}</span>
            </Knopf>
          );
        })}
      </div>

      {modul && (
        <section ref={liste} className="card kurs-lektionen" aria-label={`Lektionen in ${modul.titel}`}>
          <h2>{modul.titel}</h2>
          <ol>
            {lektionen(modul).map((r, i) => {
              const fertig = gelerntAm(modul.id, r.id) !== undefined;
              const offen = lektionOffen(modul, r.id);
              return (
                <li key={r.id}>
                  <button type="button" className="c-modul" disabled={!offen} onClick={() => onLektion(modul.id, r.id)}>
                    <span className={'kurs-zahl' + (fertig ? ' fertig' : '')}>{fertig ? <Icon name="haken" groesse={18} /> : offen ? i + 1 : <Icon name="schloss" groesse={16} />}</span>
                    <span className="c-modul-text">
                      <span className="c-modul-titel">{r.titel}</span>
                      <span className="c-label-text">{fertig ? 'Geschafft – noch einmal ansehen' : offen ? `${r.karten!.length} Karten` : 'Erst die Lektion davor'}</span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
          {sichtbar(modul).length > 0 && (
            <div className="kurs-knoepfe">
              <Knopf k="nc" onClick={() => onUeben(modul.id)}>
                Gelerntes wiederholen
              </Knopf>
              {modul.check && kapitelGeschafft(modul) && (
                <Knopf k="nc" onClick={() => onQuiz(modul.id)}>
                  Kapitel-Quiz
                  {sterne[modul.id] && (
                    <span className="kurs-sterne" aria-label={`zuletzt ${sterne[modul.id]} von 3 Sternen`}>
                      {[1, 2, 3].map((n) => (
                        <Icon key={n} name="stern" groesse={16} className={n <= sterne[modul.id] ? 'an' : ''} />
                      ))}
                    </span>
                  )}
                </Knopf>
              )}
            </div>
          )}
        </section>
      )}
    </main>
  );
}
