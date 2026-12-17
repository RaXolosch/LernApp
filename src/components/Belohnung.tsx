// Tagesziel- und Serien-Karte für die Startseite, Hinweis auf neue Abzeichen.
import type { Abzeichen } from '../lib/belohnung';
import type { Belohnung } from '../lib/useBelohnung';

const minuten = (ms: number) => Math.floor(ms / 60_000);

export function TageszielKarte({ b, onAbzeichen }: { b: Belohnung; onAbzeichen: () => void }) {
  const heute = minuten(b.heuteMs);
  const geschafft = b.heuteMs >= b.ziel * 60_000;
  const anteil = Math.min(1, b.heuteMs / (b.ziel * 60_000));
  const serie = b.serie.laenge;
  return (
    <section className="karte tagesziel-karte" aria-label="Tagesziel und Serie">
      <div className="tagesziel-teil">
        <span className="tagesziel-label">🎯 Tagesziel</span>
        <div
          className={'tagesziel-balken' + (geschafft ? ' voll' : '')}
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={b.ziel}
          aria-valuenow={Math.min(heute, b.ziel)}
          aria-label={`${heute} von ${b.ziel} Minuten`}
        >
          <span style={{ width: `${anteil * 100}%` }} />
        </div>
        <span className="tagesziel-text">
          {geschafft ? `Geschafft! ${heute} Min heute 🎉` : `${heute} von ${b.ziel} Min · noch ${b.ziel - heute} Min`}
        </span>
      </div>
      <button type="button" className="serie-teil" onClick={onAbzeichen} aria-label={`Serie: ${serie} Tage. Abzeichen ansehen`}>
        <span className={'serie-flamme' + (serie > 0 ? ' an' : '')} aria-hidden="true">
          🔥
        </span>
        <span className="serie-zahl">{serie}</span>
        <span className="serie-text">{serie === 1 ? 'Tag' : 'Tage'} Serie</span>
      </button>
    </section>
  );
}

export function NeueAbzeichen({ neue, onOk, onAnsehen }: { neue: Abzeichen[]; onOk: () => void; onAnsehen: () => void }) {
  return (
    <section className="karte neuigkeit abzeichen-neu" aria-label="Neues Abzeichen">
      <h2>🏅 {neue.length === 1 ? 'Neues Abzeichen!' : `${neue.length} neue Abzeichen!`}</h2>
      <ul className="abzeichen-neu-liste">
        {neue.map((a) => (
          <li key={a.id}>
            <span className="abzeichen-neu-icon" aria-hidden="true">
              {a.icon}
            </span>
            <span>
              <strong>{a.titel}</strong>
              <br />
              <span className="feld-hinweis">{a.text}</span>
            </span>
          </li>
        ))}
      </ul>
      <div className="knopf-reihe">
        <button type="button" className="knopf haupt" onClick={onOk}>
          Super 👍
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
