import { useEffect, useState } from 'react';
import { antwortenFuerModule, letzteProbe, lernzeitEintraege, type ProbeErgebnis, type Profil } from '../lib/db';
import { Icon } from '../components/Icon';
import { fachVars } from '../lib/faecher';
import { schwacheThemen, wannText, type ThemaFehler } from '../lib/klassenarbeit';
import { dauerText, tagIso, zeitFuerModule } from '../lib/lernzeit';
import type { Klassenarbeit } from '../lib/types';

type Props = {
  arbeit: Klassenarbeit;
  profil: Profil;
  onProbe: () => void;
  /** Alle Themen gemischt (Tagesplan) */
  onTagesplan: () => void;
  /** Nur ein Thema üben (Index in arbeit.themen) */
  onThema: (index: number) => void;
  onZurueck: () => void;
};

export function Spickzettel({ arbeit, profil, onProbe, onTagesplan, onThema, onZurueck }: Props) {
  const [schwach, setSchwach] = useState<ThemaFehler[] | null>(null);
  const [probe, setProbe] = useState<ProbeErgebnis | undefined>();
  const [geuebt, setGeuebt] = useState(0);

  useEffect(() => {
    antwortenFuerModule(profil.id, arbeit.module).then((a) => setSchwach(schwacheThemen(arbeit, a)));
    letzteProbe(profil.id, `arbeit:${arbeit.id}`).then(setProbe);
    // Lernzeit für die Module der Arbeit in den 14 Tagen davor
    const [j, m, t] = arbeit.datum.split('-').map(Number);
    const ab = tagIso(new Date(j, m - 1, t - 14).getTime());
    lernzeitEintraege(profil.id).then((e) => setGeuebt(zeitFuerModule(e, arbeit.module, ab)));
  }, [arbeit, profil.id]);

  const [j, m, t] = arbeit.datum.split('-').map(Number);
  const datum = new Date(j, m - 1, t).toLocaleDateString('de-DE', { weekday: 'long', day: '2-digit', month: '2-digit' });
  const jetzt = Date.now();

  return (
    <main className="seite c-seite fach-thema" style={fachVars(arbeit.fach)}>
      <header className="c-seiten-kopf">
        <button type="button" className="c-neben c-icon-knopf" onClick={onZurueck} aria-label="Zurück">
          <Icon name="zurueck" />
        </button>
        <div className="c-kopf-text">
          <span className="c-label c-akzent">
            Spickzettel · {arbeit.fach} · {datum}
          </span>
          <h1 className="c-seiten-titel">{arbeit.titel}</h1>
          <span className="c-label-text">
            Die Arbeit ist {wannText(arbeit, jetzt)}
            {geuebt > 0 && ` · dafür schon ${dauerText(geuebt)} geübt`}
            {probe && ` · letzte Probearbeit: Note ${probe.note} (${probe.richtig} von ${probe.gesamt} richtig)`}
          </span>
        </div>
        <div className="c-kopf-knoepfe">
          <button type="button" className="knopf" onClick={onProbe}>
            {probe ? 'Probearbeit noch mal' : 'Probearbeit'}
          </button>
          <button type="button" className="knopf haupt" onClick={onTagesplan}>
            Alle Themen üben
          </button>
        </div>
      </header>

      {schwach && (
        <section className="c-karte c-achtung" aria-label="Darauf musst du achten">
          <Icon name="warnung" />
          {schwach.length === 0 ? (
            <p>
              <strong>Darauf musst du achten:</strong> In diesen Themen hattest du noch keine Fehler – super! Lies trotzdem alles einmal durch.
            </p>
          ) : (
            <div>
              <strong>Darauf musst du achten:</strong>
              <ul>
                {schwach.map(({ thema, fehler }) => (
                  <li key={thema.titel}>
                    {thema.titel}
                    <span className="c-fehler-zahl">{fehler}× falsch</span>
                    {thema.falle && <span className="c-muted"> – {thema.falle}</span>}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      )}

      <div className="c-raster">
        {arbeit.themen.map((t, i) => (
          <article key={t.titel} className="c-karte c-spick-thema">
            <h2 className="c-spick-titel">{t.titel}</h2>
            <ul className="c-spick-liste">
              <li>{t.regel}</li>
              <li>
                <span className="c-label">Beispiel</span>
                {t.beispiel}
              </li>
              {t.merkspruch && (
                <li>
                  <span className="c-label c-akzent">Merkspruch</span>
                  {t.merkspruch}
                </li>
              )}
            </ul>
            {t.falle && (
              <p className="c-spick-falle">
                <Icon name="warnung" groesse={18} />
                <span>
                  <strong>Typische Falle:</strong> {t.falle}
                </span>
              </p>
            )}
            <button type="button" className="c-neben" onClick={() => onThema(i)}>
              Nur dieses Thema üben
            </button>
          </article>
        ))}
      </div>
    </main>
  );
}
