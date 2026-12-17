// Tagesziel-Karte für die Startseite (Design C) und Hinweis auf neue Abzeichen.
import { Icon } from './Icon';
import type { Abzeichen } from '../lib/belohnung';
import { WOCHENTAGE } from '../lib/kalender';
import { dauerText } from '../lib/lernzeit';
import type { Belohnung } from '../lib/useBelohnung';

const minuten = (ms: number) => Math.floor(ms / 60_000);

export function TageszielKarte({ b, heute, onAbzeichen }: { b: Belohnung; heute: string; onAbzeichen: () => void }) {
  const min = minuten(b.heuteMs);
  const anteil = Math.min(1, b.heuteMs / (b.ziel * 60_000));
  const segmente = Math.round(anteil * 4);
  const serie = b.serie.laenge;
  const max = Math.max(...b.woche.map((t) => t.ms), 1);
  return (
    <button type="button" className="c-karte c-tagesziel" onClick={onAbzeichen} aria-label={`Tagesziel: ${min} von ${b.ziel} Minuten, Serie ${serie} Tage. Abzeichen ansehen`}>
      <span className="c-label">Tagesziel</span>
      <span className="c-ziel-zeile">
        <span className="c-zahl">{min}</span>
        <span className="c-muted">von {b.ziel} Min.</span>
        {anteil >= 1 && <span className="c-geschafft">geschafft</span>}
      </span>
      <span className="c-segmente vier" aria-hidden="true">
        {[0, 1, 2, 3].map((i) => (
          <span key={i} className={i < segmente ? 'an' : ''} />
        ))}
      </span>
      <span className="c-serie-zeile">
        <span className="c-serie-zahl">{serie}</span>
        <span>{serie === 1 ? 'Tag' : 'Tage'} Serie</span>
        {serie > 0 && <span className="c-klein c-rechts">{b.serie.freierTagVerbraucht ? 'freier Tag genutzt' : '1 freier Tag übrig'}</span>}
      </span>
      <span className="c-woche" aria-hidden="true">
        {b.woche.map((t, i) => (
          <span key={t.datum} className="c-woche-tag" title={`${WOCHENTAGE[i]}: ${t.ms ? dauerText(t.ms) : '–'}`}>
            <span className={'c-woche-balken' + (t.datum === heute ? ' heute' : '')} style={{ height: t.ms > 0 ? `${Math.max(8, (t.ms / max) * 100)}%` : '4%' }} />
          </span>
        ))}
      </span>
    </button>
  );
}

export function NeueAbzeichen({ neue, onOk, onAnsehen }: { neue: Abzeichen[]; onOk: () => void; onAnsehen: () => void }) {
  return (
    <section className="c-karte c-hinweis" aria-label="Neues Abzeichen">
      <span className="c-label c-akzent">{neue.length === 1 ? 'Neues Abzeichen' : `${neue.length} neue Abzeichen`}</span>
      <ul className="abzeichen-neu-liste">
        {neue.map((a) => (
          <li key={a.id}>
            <span className="abzeichen-neu-icon" aria-hidden="true">
              <Icon name="abzeichen" groesse={26} />
            </span>
            <span>
              <strong>{a.titel}</strong>
              <br />
              <span className="c-muted">{a.text}</span>
            </span>
          </li>
        ))}
      </ul>
      <div className="c-knoepfe">
        <button type="button" className="knopf haupt" onClick={onOk}>
          Super
        </button>
        <button
          type="button"
          className="knopf"
          onClick={() => {
            onOk();
            onAnsehen();
          }}
        >
          Alle Abzeichen
        </button>
      </div>
    </section>
  );
}
