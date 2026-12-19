// Tagesziel-Karte für die Startseite (Design C) und Hinweis auf neue Abzeichen.
import { Icon } from './Icon';
import type { Abzeichen } from '../lib/belohnung';
import { WOCHENTAGE } from '../lib/kalender';
import { dauerText } from '../lib/lernzeit';
import type { Belohnung } from '../lib/useBelohnung';
import { Knopf } from './Knopf';

const minuten = (ms: number) => Math.floor(ms / 60_000);

export function TageszielKarte({ b, heute, onAbzeichen }: { b: Belohnung; heute: string; onAbzeichen: () => void }) {
  const min = minuten(b.heuteMs);
  const anteil = Math.min(1, b.heuteMs / (b.ziel * 60_000));
  const segmente = Math.round(anteil * 4);
  const serie = b.serie.laenge;
  const max = Math.max(...b.woche.map((t) => t.ms), 1);
  return (
    <button type="button" className="card c-tagesziel st-ziel" onClick={onAbzeichen} aria-label={`Tagesziel: ${min} von ${b.ziel} Minuten, Serie ${serie} Tage. Abzeichen ansehen`}>
      <span className="cap">Tagesziel</span>
      <span className="row st-ziel-zeile">
        <span className="disp st-ziel-zahl">{min}</span>
        <span className="muted">von {b.ziel} Min.</span>
        {anteil >= 1 && <span className="tag ok sp">geschafft</span>}
      </span>
      <span className="segs" aria-hidden="true">
        {[0, 1, 2, 3].map((i) => (
          <i key={i} className={i < segmente ? 'on' : ''} />
        ))}
      </span>
      <span className="st-serie">
        <span className={'st-serie-icon' + (serie > 0 ? ' an' : '')} aria-hidden="true">
          <Icon name="flamme" groesse={30} />
        </span>
        <span className="st-serie-text">
          <span className="disp st-serie-titel">
            {serie} {serie === 1 ? 'Tag' : 'Tage'} Serie
          </span>
          <span className="small muted">{serie === 0 ? 'Lern heute, dann geht’s los' : b.serie.freierTagVerbraucht ? 'Freier Tag diese Woche genutzt' : '1 freier Tag übrig'}</span>
        </span>
      </span>
      <span className="st-bars" aria-hidden="true">
        {b.woche.map((t, i) => (
          <i
            key={t.datum}
            className={t.datum === heute ? 'on' : ''}
            title={`${WOCHENTAGE[i]}: ${t.ms ? dauerText(t.ms) : '–'}`}
            style={{ height: t.ms > 0 ? `${Math.max(12, (t.ms / max) * 100)}%` : '8%' }}
          />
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
        <Knopf type="button" k="pri" onClick={onOk}>
          Super
        </Knopf>
        <Knopf
          type="button"
         
          onClick={() => {
            onOk();
            onAnsehen();
          }}
        >
          Alle Abzeichen
        </Knopf>
      </div>
    </section>
  );
}
