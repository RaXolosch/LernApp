import { NAME_MAX } from '../lib/startseite';
import { useState } from 'react';
import { BUNDESLAENDER, klassenFuer, SCHULFORMEN } from '../lib/profil';
import { Knopf } from './Knopf';
import { Icon } from './Icon';
import { NamensEmblem } from './NamensEmblem';

export const AVATARE = ['🦊', '🐼', '🐯', '🐸', '🦉', '🐙', '🦄', '🐲', '🚀', '⚽', '🎮', '🎸'];

export type ProfilWerte = {
  name: string;
  avatar: string;
  klasse?: number;
  schulform?: string;
  bundesland?: string;
  geburtstag?: string;
};
type Gespeichert = Required<Omit<ProfilWerte, 'geburtstag'>> & {
  geburtstag?: string;
};

const MONATE = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
const TAGE_IM_MONAT = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

type Props = {
  start?: Partial<ProfilWerte>;
  titel: string;
  hinweis?: string;
  knopf: string;
  onSpeichern: (werte: Gespeichert) => void;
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
  // Geburtstag nur Tag und Monat ("MM-TT"), freiwillig
  const [gMonat, setGMonat] = useState(start?.geburtstag ? Number(start.geburtstag.slice(0, 2)) : 0);
  const [gTag, setGTag] = useState(start?.geburtstag ? Number(start.geburtstag.slice(3, 5)) : 0);
  const geburtstag = gMonat && gTag ? `${String(gMonat).padStart(2, '0')}-${String(Math.min(gTag, TAGE_IM_MONAT[gMonat - 1])).padStart(2, '0')}` : undefined;

  const fertig = !!name.trim() && klasse !== undefined && !!schulform && !!bundesland;

  return (
    <form
      className="card profil-formular"
      onSubmit={(e) => {
        e.preventDefault();
        if (fertig)
          onSpeichern({
            name: name.trim(),
            avatar,
            klasse: klasse!,
            schulform,
            bundesland,
            geburtstag,
          });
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
        <div className="lbl">Schulform</div>
        <div className="row pf-chips" role="group" aria-label="Schulform">
          {SCHULFORMEN.map((x) => (
            <button
              key={x}
              type="button"
              className={'chip' + (x === schulform ? ' on' : '')}
              aria-pressed={x === schulform}
              onClick={() => {
                setSchulform(x);
                // Klasse passt nicht zur neuen Schulform: neu wählen lassen
                if (klasse !== undefined && !klassenFuer(x).includes(klasse)) setKlasse(undefined);
              }}
            >
              {x}
            </button>
          ))}
        </div>
      </div>

      <div>
        <div className="lbl">Klasse</div>
        <div className="row pf-chips" role="group" aria-label="Klasse">
          {klassenFuer(schulform || undefined).map((k) => (
            <button key={k} type="button" className={'chip pf-klasse' + (k === klasse ? ' on' : '')} aria-pressed={k === klasse} onClick={() => setKlasse(k)}>
              {k}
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

      <div>
        <div className="lbl">Geburtstag (freiwillig, ohne Jahr)</div>
        <div className="row pf-geburtstag">
          <select className="inp" aria-label="Geburtstag: Tag" value={gTag} onChange={(e) => setGTag(Number(e.target.value))}>
            <option value={0}>Tag</option>
            {Array.from({ length: 31 }, (_, i) => i + 1).map((t) => (
              <option key={t} value={t}>
                {t}.
              </option>
            ))}
          </select>
          <select className="inp" aria-label="Geburtstag: Monat" value={gMonat} onChange={(e) => setGMonat(Number(e.target.value))}>
            <option value={0}>Monat</option>
            {MONATE.map((m, i) => (
              <option key={m} value={i + 1}>
                {m}
              </option>
            ))}
          </select>
        </div>
        <span className="small dim pf-hinweis">Nur für ein geheimes Abzeichen. Das Jahr wird nicht gebraucht.</span>
      </div>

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
