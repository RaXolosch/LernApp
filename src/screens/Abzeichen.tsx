// Abzeichen-Seite: Serie, Tagesziel einstellen, alle Abzeichen (erreicht / noch offen).
import { ABZEICHEN, FREIE_TAGE_PRO_WOCHE, TAGESZIEL_AUSWAHL, zielAendern } from '../lib/belohnung';
import { tagIso } from '../lib/lernzeit';
import type { Profil } from '../lib/db';
import { useBelohnung } from '../lib/useBelohnung';

type Props = { profil: Profil; onProfilAendern: (p: Profil) => void; onZurueck: () => void };

export function AbzeichenSeite({ profil, onProfilAendern, onZurueck }: Props) {
  const { belohnung: b } = useBelohnung(profil);
  if (!b) return null;
  const erreicht = ABZEICHEN.filter((a) => b.stand[a.id]).length;

  return (
    <main className="seite schmal abzeichen-seite">
      <header className="kopf">
        <button type="button" className="knopf klein leise" onClick={onZurueck}>
          ← Zurück
        </button>
      </header>
      <h1>🏅 Abzeichen</h1>

      <div className="stat-kacheln">
        <div className="karte stat-kachel">
          <span className="stat-label">🔥 Serie</span>
          <span className="stat-wert">
            {b.serie.laenge} {b.serie.laenge === 1 ? 'Tag' : 'Tage'}
          </span>
        </div>
        <div className="karte stat-kachel">
          <span className="stat-label">Beste Serie</span>
          <span className="stat-wert">
            {b.besteSerie} {b.besteSerie === 1 ? 'Tag' : 'Tage'}
          </span>
        </div>
        <div className="karte stat-kachel">
          <span className="stat-label">Abzeichen</span>
          <span className="stat-wert">
            {erreicht} von {ABZEICHEN.length}
          </span>
        </div>
      </div>

      <section className="karte">
        <h2>So funktioniert die Serie</h2>
        <p>
          Jeder Tag, an dem du dein Tagesziel schaffst, zählt. {FREIE_TAGE_PRO_WOCHE === 1 ? 'Einen Tag' : `${FREIE_TAGE_PRO_WOCHE} Tage`} pro Woche
          darfst du aussetzen, ohne dass die Serie reißt.
        </p>
        {b.serie.laenge > 0 && (
          <p className="feld-hinweis">
            {b.serie.freierTagVerbraucht ? 'Deinen freien Tag hast du diese Woche schon genutzt.' : 'Diese Woche hast du noch einen freien Tag.'}
          </p>
        )}
      </section>

      <section className="karte">
        <h2>🎯 Dein Tagesziel</h2>
        <p className="feld-hinweis">Wie viele Minuten willst du jeden Tag üben? Gezählt wird nur echte Übungszeit. Ein neues Ziel gilt ab heute.</p>
        <div className="knopf-reihe" role="group" aria-label="Tagesziel in Minuten">
          {TAGESZIEL_AUSWAHL.map((n) => (
            <button
              key={n}
              type="button"
              className={'knopf' + (b.ziel === n ? ' haupt' : '')}
              aria-pressed={b.ziel === n}
              onClick={() => onProfilAendern({ ...profil, tageszielVerlauf: zielAendern(profil.tageszielVerlauf, tagIso(Date.now()), n) })}
            >
              {n} Min
            </button>
          ))}
        </div>
      </section>

      <h2>Alle Abzeichen</h2>
      <ul className="abzeichen-raster">
        {ABZEICHEN.map((a) => {
          const s = b.stand[a.id];
          return (
            <li key={a.id} className={'karte abzeichen' + (s ? ' erreicht' : '')}>
              <span className="abzeichen-icon" aria-hidden="true">
                {s ? a.icon : '🔒'}
              </span>
              <span className="abzeichen-titel">{a.titel}</span>
              <span className="abzeichen-text">{s ? `Geschafft am ${new Date(s.zeit).toLocaleDateString('de-DE')}` : a.text}</span>
            </li>
          );
        })}
      </ul>
    </main>
  );
}
