import { useEffect, useState } from 'react';
import { alleArbeiten, findeModul } from '../lib/content';
import { lernzeitEintraege, type Profil } from '../lib/db';
import { fachStil, fachVars } from '../lib/faecher';
import { WOCHENTAGE, datumLang } from '../lib/kalender';
import { dauerText, tagIso, zeitFuerModule, zusammenfassen, type LernEintrag } from '../lib/lernzeit';

type Props = { profil: Profil; onZurueck: () => void };

const TAG = 86_400_000;

export function Statistik({ profil, onZurueck }: Props) {
  const [eintraege, setEintraege] = useState<LernEintrag[] | null>(null);
  const [gewaehlt, setGewaehlt] = useState<number | null>(null);

  useEffect(() => {
    lernzeitEintraege(profil.id).then(setEintraege);
  }, [profil.id]);

  if (!eintraege) return null;

  const jetzt = Date.now();
  const heute = tagIso(jetzt);
  const z = zusammenfassen(eintraege, jetzt);
  const max = Math.max(...z.balken.map((b) => b.ms), 1);
  const heuteIndex = z.balken.findIndex((b) => b.datum === heute);
  const zeigeIndex = gewaehlt ?? heuteIndex;

  const module = [...z.proModul.entries()]
    .map(([id, zeit]) => ({ modul: findeModul(id), zeit }))
    .filter((x) => x.modul)
    .sort((a, b) => b.zeit.gesamt - a.zeit.gesamt);

  // Vor anstehenden Klassenarbeiten: Lernzeit für deren Module in den letzten 14 Tagen
  const arbeiten = alleArbeiten().filter((a) => a.datum >= heute);
  const ab = tagIso(jetzt - 14 * TAG);

  return (
    <main className="seite schmal statistik">
      <header className="kopf">
        <button type="button" className="knopf klein leise" onClick={onZurueck}>
          ← Zurück
        </button>
      </header>
      <h1>📊 Lernzeit</h1>
      <p className="feld-hinweis">Gezählt wird nur, wenn wirklich geübt wird – keine Pausen, nicht wenn die App im Hintergrund ist.</p>

      <div className="stat-kacheln">
        <div className="karte stat-kachel">
          <span className="stat-label">Heute</span>
          <span className="stat-wert">{dauerText(z.heute)}</span>
        </div>
        <div className="karte stat-kachel">
          <span className="stat-label">Diese Woche</span>
          <span className="stat-wert">{dauerText(z.woche)}</span>
        </div>
        <div className="karte stat-kachel">
          <span className="stat-label">Insgesamt</span>
          <span className="stat-wert">{dauerText(z.gesamt)}</span>
        </div>
      </div>

      <section className="karte stat-woche">
        <h2>Diese Woche</h2>
        <p className="stat-auswahl" aria-live="polite">
          {zeigeIndex >= 0 && (
            <>
              <strong>{datumLang(z.balken[zeigeIndex].datum)}:</strong> {z.balken[zeigeIndex].ms > 0 ? dauerText(z.balken[zeigeIndex].ms) : 'nicht geübt'}
            </>
          )}
        </p>
        <div className="stat-balken" role="list" aria-label="Lernzeit pro Tag">
          {z.balken.map((b, i) => (
            <button
              key={b.datum}
              type="button"
              role="listitem"
              className={'stat-spalte' + (i === zeigeIndex ? ' gewaehlt' : '') + (b.datum > heute ? ' zukunft' : '')}
              onClick={() => setGewaehlt(i)}
              aria-label={`${WOCHENTAGE[i]}: ${b.ms > 0 ? dauerText(b.ms) : 'nicht geübt'}`}
            >
              <span className="stat-saeule-platz">
                <span className="stat-saeule" style={{ height: b.ms > 0 ? `${Math.max(4, (b.ms / max) * 100)}%` : 0 }} />
              </span>
              <span className={'stat-tag' + (b.datum === heute ? ' heute' : '')}>{WOCHENTAGE[i]}</span>
            </button>
          ))}
        </div>
      </section>

      {arbeiten.length > 0 && (
        <section className="stat-arbeiten">
          <h2>Für die nächsten Arbeiten</h2>
          {arbeiten.map((a) => {
            const ms = zeitFuerModule(eintraege, a.module, ab);
            return (
              <p key={a.id} className="karte stat-arbeit fach-thema" style={fachVars(a.fach)}>
                <span>
                  {fachStil(a.fach).icon} <strong>{a.titel}</strong> · {datumLang(a.datum)}
                </span>
                <span className="stat-arbeit-zeit">{ms > 0 ? `schon ${dauerText(ms)} geübt` : 'noch nicht geübt'}</span>
              </p>
            );
          })}
        </section>
      )}

      <section className="stat-module">
        <h2>Pro Thema</h2>
        {module.length === 0 ? (
          <p className="feld-hinweis">Noch keine Lernzeit gemessen. Starte eine Runde – dann geht's los!</p>
        ) : (
          <table className="stat-tabelle">
            <thead>
              <tr>
                <th>Thema</th>
                <th>Heute</th>
                <th>Woche</th>
                <th>Gesamt</th>
                <th title="Durchschnittliche Zeit pro Aufgabe">Ø Aufgabe</th>
              </tr>
            </thead>
            <tbody>
              {module.map(({ modul, zeit }) => (
                <tr key={modul!.id}>
                  <td>
                    {fachStil(modul!.fach).icon} {modul!.titel}
                  </td>
                  <td>{zeit.heute ? dauerText(zeit.heute) : '–'}</td>
                  <td>{zeit.woche ? dauerText(zeit.woche) : '–'}</td>
                  <td>{dauerText(zeit.gesamt)}</td>
                  <td>{zeit.msProAufgabe ? `${Math.round(zeit.msProAufgabe / 1000)} s` : '–'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </main>
  );
}
