import { useEffect, useState } from 'react';
import { antwortenFuerModule, letzteProbe, lernzeitEintraege, type ProbeErgebnis, type Profil } from '../lib/db';
import { fachStil, fachVars } from '../lib/faecher';
import { schwacheThemen, tageBis, wannText, type ThemaFehler } from '../lib/klassenarbeit';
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

  return (
    <main className="seite schmal fach-thema spickzettel" style={fachVars(arbeit.fach)}>
      <header className="kopf">
        <button type="button" className="knopf klein leise" onClick={onZurueck}>
          ← Zurück
        </button>
      </header>

      <section className="modul-hero">
        <span className="modul-hero-icon">📝</span>
        <div>
          <span className="modul-hero-fach">
            Spickzettel · {fachStil(arbeit.fach).icon} {arbeit.fach}
          </span>
          <h1>{arbeit.titel}</h1>
          <p className="modul-hero-hinweis">
            Die Arbeit ist {wannText(arbeit, Date.now())}.{tageBis(arbeit.datum, Date.now()) >= 0 && ' Du schaffst das! 💪'}
          </p>
          {geuebt > 0 && <p className="spick-geuebt">⏱ Dafür schon {dauerText(geuebt)} geübt</p>}
        </div>
      </section>

      {schwach && (
        <section className="spick-achtung" aria-label="Darauf musst du achten">
          <h2>🎯 Darauf musst du achten</h2>
          {schwach.length === 0 ? (
            <p>In diesen Themen hattest du noch keine Fehler – super! Lies trotzdem alles einmal durch.</p>
          ) : (
            <ol>
              {schwach.map(({ thema, fehler }) => (
                <li key={thema.titel}>
                  <span className="spick-achtung-kopf">
                    <strong>{thema.titel}</strong>
                    <span className="spick-fehler">{fehler}× falsch</span>
                  </span>
                  {thema.falle && <span className="spick-achtung-falle">⚠️ {thema.falle}</span>}
                </li>
              ))}
            </ol>
          )}
        </section>
      )}

      <section className="karte spick-ueben" aria-label="Üben">
        <h2>🎯 Üben</h2>
        <p>Alles gemischt oder nur ein Thema, das noch nicht so gut sitzt:</p>
        <div className="spick-ueben-knoepfe">
          <button type="button" className="knopf haupt" onClick={onTagesplan}>
            ▶ Alle Themen
          </button>
          {arbeit.themen.map((t, i) => (
            <button key={t.titel} type="button" className="knopf" onClick={() => onThema(i)}>
              {t.titel}
            </button>
          ))}
        </div>
      </section>

      <section className="karte spick-probe">
        <div>
          <h2>📝 Generalprobe</h2>
          <p>
            {probe
              ? `Letzte Probearbeit: Note ${probe.note} (${probe.richtig} von ${probe.gesamt} richtig)`
              : 'Teste dich mit einer Probearbeit – mit Note!'}
          </p>
        </div>
        <button type="button" className="knopf haupt" onClick={onProbe}>
          {probe ? 'Noch mal' : 'Probearbeit schreiben'}
        </button>
      </section>

      <div className="spick-themen">
        {arbeit.themen.map((t, i) => (
          <article key={t.titel} className="karte spick-thema">
            <div className="spick-thema-kopf">
              <h3>{t.titel}</h3>
              <button type="button" className="knopf klein" onClick={() => onThema(i)}>
                ▶ Üben
              </button>
            </div>
            <p>
              <span className="spick-label">Regel</span>
              {t.regel}
            </p>
            <p className="spick-beispiel">
              <span className="spick-label">Beispiel</span>
              {t.beispiel}
            </p>
            {t.falle && (
              <p className="spick-falle">
                <span className="spick-label">⚠️ Falle</span>
                {t.falle}
              </p>
            )}
            {t.merkspruch && <p className="merkspruch">💡 {t.merkspruch}</p>}
          </article>
        ))}
      </div>
    </main>
  );
}
