import { useEffect, useState } from 'react';
import { Icon } from '../components/Icon';
import { Notenzeile } from '../components/Notenzeile';
import { SeitenKopf } from '../components/SeitenKopf';
import { sichtbar } from '../lib/ausgeblendet';
import { BUCHSTABEN, blattEintrag, type BlattEintrag } from '../lib/blatt';
import { kartenFuerModul, type Profil } from '../lib/db';
import { fachVars } from '../lib/faecher';
import { waehleFehlerheft } from '../lib/lernkartei';
import type { Modul } from '../lib/types';
import { Knopf } from '../components/Knopf';

const MAX_AUFGABEN = 20;

type Props = { modul: Modul; profil: Profil; onZurueck: () => void };

export function Uebungsblatt({ modul, profil, onZurueck }: Props) {
  const [eintraege, setEintraege] = useState<BlattEintrag[] | null>(null);

  useEffect(() => {
    kartenFuerModul(profil.id, modul.id).then((karten) =>
      setEintraege(waehleFehlerheft(sichtbar(modul), karten, MAX_AUFGABEN).map(blattEintrag)),
    );
  }, [modul, profil.id]);

  if (!eintraege) return null;

  return (
    <main className="seite blatt fach-thema" style={fachVars(modul.fach)}>
      <SeitenKopf className="nicht-drucken" label="Aus dem Fehlerheft" titel="Übungsblatt" onZurueck={onZurueck}>
        <Knopf type="button" k="pri" onClick={() => window.print()} disabled={eintraege.length === 0}>
          <Icon name="speichern" /> Drucken
        </Knopf>
      </SeitenKopf>

      <section className="blatt-kopf">
        <p className="blatt-fach">
          {modul.fach} · Übungsblatt aus dem Fehlerheft
        </p>
        <h1>{modul.titel}</h1>
        <p className="blatt-datum">Datum: ______________</p>
      </section>

      {eintraege.length === 0 ? (
        <p className="c-karte c-muted nicht-drucken">Im Fehlerheft ist gerade nichts – es gibt nichts zu drucken.</p>
      ) : (
        <>
          <ol className="blatt-liste">
            {eintraege.map((e, i) => (
              <li key={i} className="blatt-aufgabe">
                <p className="blatt-anweisung">{e.anweisung}</p>
                {e.noten && <Notenzeile bild={e.noten} klein />}
                <p className="blatt-text">{e.text}</p>
                {e.ankreuzen && (
                  <ul className="blatt-ankreuzen">
                    {e.ankreuzen.map((o) => (
                      <li key={o}>☐ {o}</li>
                    ))}
                  </ul>
                )}
                {e.links && e.rechts && (
                  <div className="blatt-zuordnen">
                    <ol>
                      {e.links.map((l) => (
                        <li key={l}>{l}</li>
                      ))}
                    </ol>
                    <ul>
                      {e.rechts.map((r, j) => (
                        <li key={r}>
                          {BUCHSTABEN[j]}) {r}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                {e.teile && <p className="blatt-teile">{e.teile.join('  /  ')}</p>}
                {Array.from({ length: e.linien }, (_, j) => (
                  <div key={j} className="blatt-linie" />
                ))}
              </li>
            ))}
          </ol>

          <section className="blatt-loesungen">
            <h2>Lösungen</h2>
            <ol>
              {eintraege.map((e, i) => (
                <li key={i}>{e.loesung}</li>
              ))}
            </ol>
          </section>
        </>
      )}
    </main>
  );
}
