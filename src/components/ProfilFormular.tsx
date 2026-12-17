import { useState } from 'react';
import { BUNDESLAENDER, KLASSEN, SCHULFORMEN } from '../lib/profil';

export const AVATARE = ['🦊', '🐼', '🐯', '🐸', '🦉', '🐙', '🦄', '🐲', '🚀', '⚽', '🎮', '🎸'];

export type ProfilWerte = { name: string; avatar: string; klasse?: number; schulform?: string; bundesland?: string };

type Props = {
  start?: Partial<ProfilWerte>;
  titel: string;
  hinweis?: string;
  knopf: string;
  onSpeichern: (werte: Required<ProfilWerte>) => void;
  onAbbrechen?: () => void;
  /** Nur beim Bearbeiten: Profil löschen (fragt vorher nach) */
  onLoeschen?: () => void;
};

/** Spitzname, Avatar, Klasse, Schulform, Bundesland – für neue Profile, zum Bearbeiten und zum Nachfragen. */
export function ProfilFormular({ start, titel, hinweis, knopf, onSpeichern, onAbbrechen, onLoeschen }: Props) {
  const [name, setName] = useState(start?.name ?? '');
  const [avatar, setAvatar] = useState(start?.avatar ?? AVATARE[0]);
  const [klasse, setKlasse] = useState(start?.klasse);
  const [schulform, setSchulform] = useState(start?.schulform ?? '');
  const [bundesland, setBundesland] = useState(start?.bundesland ?? '');
  const [loeschenFragen, setLoeschenFragen] = useState(false);

  const fertig = !!name.trim() && klasse !== undefined && !!schulform && !!bundesland;

  return (
    <form
      className="c-karte profil-formular"
      onSubmit={(e) => {
        e.preventDefault();
        if (fertig) onSpeichern({ name: name.trim(), avatar, klasse: klasse!, schulform, bundesland });
      }}
    >
      <h2 className="c-ueberschrift">{titel}</h2>
      {hinweis && <p className="c-text-muted-14 c-ohne-rand">{hinweis}</p>}

      <label className="feld">
        <span>Spitzname</span>
        <input value={name} onChange={(e) => setName(e.target.value)} maxLength={20} autoComplete="off" placeholder="z. B. Blitz" />
      </label>
      <p className="hinweis">Bitte keinen echten Namen – ein Spitzname reicht.</p>

      <div className="avatar-wahl" role="group" aria-label="Avatar">
        {AVATARE.map((a) => (
          <button
            key={a}
            type="button"
            className={'avatar-knopf' + (a === avatar ? ' aktiv' : '')}
            onClick={() => setAvatar(a)}
            aria-pressed={a === avatar}
          >
            {a}
          </button>
        ))}
      </div>

      <div className="feld">
        <span>Klasse</span>
        <div className="klassen-wahl" role="group" aria-label="Klasse">
          {KLASSEN.map((k) => (
            <button key={k} type="button" className={'c-neben c-note-knopf' + (k === klasse ? ' an' : '')} aria-pressed={k === klasse} onClick={() => setKlasse(k)}>
              {k}
            </button>
          ))}
        </div>
      </div>

      <label className="feld">
        <span>Schulform</span>
        <select value={schulform} onChange={(e) => setSchulform(e.target.value)}>
          <option value="" disabled>
            Bitte wählen …
          </option>
          {SCHULFORMEN.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      </label>

      <label className="feld">
        <span>Bundesland</span>
        <select value={bundesland} onChange={(e) => setBundesland(e.target.value)}>
          <option value="" disabled>
            Bitte wählen …
          </option>
          {BUNDESLAENDER.map((b) => (
            <option key={b}>{b}</option>
          ))}
        </select>
      </label>

      <div className="knopf-reihe">
        {onAbbrechen && (
          <button type="button" className="c-neben" onClick={onAbbrechen}>
            Abbrechen
          </button>
        )}
        <button type="submit" className="knopf haupt" disabled={!fertig}>
          {knopf}
        </button>
      </div>

      {onLoeschen && !loeschenFragen && (
        <p className="profil-loeschen">
          <button type="button" className="c-leise c-gefahr-text" onClick={() => setLoeschenFragen(true)}>
            Profil löschen
          </button>
        </p>
      )}
      {onLoeschen && loeschenFragen && (
        <div className="profil-loeschen-frage" role="alertdialog" aria-label="Profil wirklich löschen?">
          <p>
            <strong>
              {start?.avatar} {start?.name} wirklich löschen?
            </strong>{' '}
            Dann ist alles weg: Fortschritt, Fehlerheft, Kalender, Noten und Lernzeit. Tipp: Vorher eine Datensicherung machen.
          </p>
          <div className="knopf-reihe">
            <button type="button" className="knopf gefahr" onClick={onLoeschen}>
              Ja, löschen
            </button>
            <button type="button" className="c-neben" onClick={() => setLoeschenFragen(false)}>
              Nein, behalten
            </button>
          </div>
        </div>
      )}
    </form>
  );
}
