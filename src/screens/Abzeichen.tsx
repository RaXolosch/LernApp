// Abzeichen-Seite: Serie, Tagesziel einstellen, alle Abzeichen (erreicht / noch offen).
import { Icon } from '../components/Icon';
import { SeitenKopf } from '../components/SeitenKopf';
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
    <main className="seite c-seite schmal abzeichen-seite">
      <SeitenKopf label="Dein Können" titel="Abzeichen" onZurueck={onZurueck} />

      <div className="c-stat-kacheln drei">
        <section className="c-karte c-stat-kachel">
          <span className="c-label">Serie</span>
          <span className="c-stat-wert">
            <span className="c-akzent-text">{b.serie.laenge}</span> <span className="c-stat-einheit">{b.serie.laenge === 1 ? 'Tag' : 'Tage'}</span>
          </span>
        </section>
        <section className="c-karte c-stat-kachel">
          <span className="c-label">Beste Serie</span>
          <span className="c-stat-wert">
            {b.besteSerie} <span className="c-stat-einheit">{b.besteSerie === 1 ? 'Tag' : 'Tage'}</span>
          </span>
        </section>
        <section className="c-karte c-stat-kachel">
          <span className="c-label">Abzeichen</span>
          <span className="c-stat-wert">
            {erreicht} <span className="c-stat-einheit">von {ABZEICHEN.length}</span>
          </span>
        </section>
      </div>

      <section className="c-karte">
        <span className="c-label">So funktioniert die Serie</span>
        <p className="c-ohne-rand">
          Jeder Tag, an dem du dein Tagesziel schaffst, zählt. {FREIE_TAGE_PRO_WOCHE === 1 ? 'Einen Tag' : `${FREIE_TAGE_PRO_WOCHE} Tage`} pro Woche
          darfst du aussetzen, ohne dass die Serie reißt.
        </p>
        {b.serie.laenge > 0 && (
          <p className="c-label-text c-ohne-rand">
            {b.serie.freierTagVerbraucht ? 'Deinen freien Tag hast du diese Woche schon genutzt.' : 'Diese Woche hast du noch einen freien Tag.'}
          </p>
        )}
      </section>

      <section className="c-karte">
        <span className="c-label">Dein Tagesziel</span>
        <p className="c-label-text c-ohne-rand">Wie viele Minuten willst du jeden Tag üben? Gezählt wird nur echte Übungszeit. Ein neues Ziel gilt ab heute.</p>
        <div className="c-umschalter c-links" role="group" aria-label="Tagesziel in Minuten">
          {TAGESZIEL_AUSWAHL.map((n) => (
            <button
              key={n}
              type="button"
              className={b.ziel === n ? 'an' : ''}
              aria-pressed={b.ziel === n}
              onClick={() => onProfilAendern({ ...profil, tageszielVerlauf: zielAendern(profil.tageszielVerlauf, tagIso(Date.now()), n) })}
            >
              {n} Min.
            </button>
          ))}
        </div>
      </section>

      <h2 className="c-ueberschrift-h2">Alle Abzeichen</h2>
      <ul className="abzeichen-raster">
        {ABZEICHEN.map((a) => {
          const s = b.stand[a.id];
          return (
            <li key={a.id} className={'c-karte abzeichen' + (s ? ' erreicht' : '')}>
              <span className="abzeichen-icon" aria-hidden="true">
                <Icon name={s ? 'abzeichen' : 'schloss'} groesse={22} />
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
