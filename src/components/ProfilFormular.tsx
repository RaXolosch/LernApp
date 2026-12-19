import { NAME_MAX } from '../lib/startseite';
import { useState } from 'react';
import { BUNDESLAENDER, KLASSEN, SCHULFORMEN } from '../lib/profil';
import { Knopf } from './Knopf';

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
        <span>Spitzname (max. {NAME_MAX} Zeichen)</span>
        <input value={name} onChange={(e) => setName(e.target.value)} maxLength={NAME_MAX} autoComplete="off" placeholder="z. B. Blitz" />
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
            <Knopf key={k} k={'sm' + (k === klasse ? ' sel' : '')} className="c-note-knopf" aria-pressed={k === klasse} onClick={() => setKlasse(k)}>
              {k}
            </Knopf>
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
          <Knopf type="button" onClick={onAbbrechen}>
            Abbrechen
          </Knopf>
        )}
        <Knopf type="submit" k="pri" disabled={!fertig}>
          {knopf}
        </Knopf>
      </div>

      {onLoeschen && !loeschenFragen && (
        <p className="profil-loeschen">
          <Knopf type="button" k="nc" className="c-gefahr-text" onClick={() => setLoeschenFragen(true)}>
            Profil löschen
          </Knopf>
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
            <Knopf type="button" k="badb" onClick={onLoeschen}>
              Ja, löschen
            </Knopf>
            <Knopf type="button" onClick={() => setLoeschenFragen(false)}>
              Nein, behalten
            </Knopf>
          </div>
        </div>
      )}
    </form>
  );
}
