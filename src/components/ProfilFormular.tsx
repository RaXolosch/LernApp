import { NAME_MAX } from '../lib/startseite';
import { useState } from 'react';
import { BUNDESLAENDER, KLASSEN, SCHULFORMEN } from '../lib/profil';
import { Knopf } from './Knopf';
import { Icon } from './Icon';
import { NamensEmblem } from './NamensEmblem';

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
      className="card profil-formular"
      onSubmit={(e) => {
        e.preventDefault();
        if (fertig) onSpeichern({ name: name.trim(), avatar, klasse: klasse!, schulform, bundesland });
      }}
    >
      <h2 className="disp pf-titel">{titel}</h2>
      {hinweis && <p className="small muted">{hinweis}</p>}

      <div className="row pf-oben">
        <span className="pf-emblem" aria-hidden="true">
          <NamensEmblem name={name || '?'} />
        </span>
        <label className="grow">
          <span className="lbl">Spitzname (max. {NAME_MAX} Zeichen)</span>
          <input className="inp" value={name} onChange={(e) => setName(e.target.value)} maxLength={NAME_MAX} autoComplete="off" placeholder="z. B. Blitz" />
          <span className="small dim pf-hinweis">Steht im Namens-Abzeichen und in der Begrüßung. Bitte keinen echten Namen – ein Spitzname reicht.</span>
        </label>
      </div>

      <div>
        <div className="lbl">Avatar</div>
        <div className="row pf-chips" role="group" aria-label="Avatar">
          {AVATARE.map((x) => (
            <button key={x} type="button" className={'chip pf-avatar' + (x === avatar ? ' on' : '')} onClick={() => setAvatar(x)} aria-pressed={x === avatar}>
              {x}
            </button>
          ))}
        </div>
      </div>

      <div>
        <div className="lbl">Klasse</div>
        <div className="row pf-chips" role="group" aria-label="Klasse">
          {KLASSEN.map((k) => (
            <button key={k} type="button" className={'chip pf-klasse' + (k === klasse ? ' on' : '')} aria-pressed={k === klasse} onClick={() => setKlasse(k)}>
              {k}
            </button>
          ))}
        </div>
      </div>

      <div>
        <div className="lbl">Schulform</div>
        <div className="row pf-chips" role="group" aria-label="Schulform">
          {SCHULFORMEN.map((x) => (
            <button key={x} type="button" className={'chip' + (x === schulform ? ' on' : '')} aria-pressed={x === schulform} onClick={() => setSchulform(x)}>
              {x}
            </button>
          ))}
        </div>
      </div>

      <label>
        <span className="lbl">Bundesland</span>
        <select className="inp" value={bundesland} onChange={(e) => setBundesland(e.target.value)}>
          <option value="" disabled>
            Bitte wählen …
          </option>
          {BUNDESLAENDER.map((b) => (
            <option key={b}>{b}</option>
          ))}
        </select>
      </label>

      <div className="row pf-fuss">
        {onAbbrechen && (
          <Knopf k="sm" onClick={onAbbrechen}>
            Abbrechen
          </Knopf>
        )}
        <span className="sp" />
        <Knopf type="submit" k="pri" disabled={!fertig}>
          {knopf}
          <Icon name="weiter" />
        </Knopf>
      </div>

      {onLoeschen && !loeschenFragen && (
        <p className="profil-loeschen">
          <Knopf k="sm nc badb" onClick={() => setLoeschenFragen(true)}>
            <Icon name="loeschen" />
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
