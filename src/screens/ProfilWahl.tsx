import { useEffect, useState } from 'react';
import { db, type Profil } from '../lib/db';

const AVATARE = ['🦊', '🐼', '🐯', '🐸', '🦉', '🐙', '🦄', '🐲', '🚀', '⚽', '🎮', '🎸'];

type Props = { onGewaehlt: (p: Profil) => void; onSicherung: () => void };

export function ProfilWahl({ onGewaehlt, onSicherung }: Props) {
  const [profile, setProfile] = useState<Profil[] | null>(null);
  const [neu, setNeu] = useState(false);
  const [name, setName] = useState('');
  const [avatar, setAvatar] = useState(AVATARE[0]);

  useEffect(() => {
    db.profile.toArray().then((p) => {
      setProfile(p);
      if (p.length === 0) setNeu(true);
    });
  }, []);

  const anlegen = async () => {
    const spitzname = name.trim();
    if (!spitzname) return;
    const id = await db.profile.add({ name: spitzname, avatar, erstellt: Date.now() });
    const p = await db.profile.get(id);
    if (p) onGewaehlt(p);
  };

  if (profile === null) return null;

  return (
    <main className="seite schmal">
      <h1>Wer lernt heute?</h1>
      {!neu && (
        <>
          <div className="profil-liste">
            {profile.map((p) => (
              <button key={p.id} type="button" className="profil-karte" onClick={() => onGewaehlt(p)}>
                <span className="avatar">{p.avatar}</span>
                <span>{p.name}</span>
              </button>
            ))}
          </div>
          <button type="button" className="knopf" onClick={() => setNeu(true)}>
            + Neues Profil
          </button>
        </>
      )}
      {neu && (
        <form
          className="karte"
          onSubmit={(e) => {
            e.preventDefault();
            void anlegen();
          }}
        >
          <label className="feld">
            <span>Spitzname</span>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={20}
              autoComplete="off"
              placeholder="z. B. Blitz"
            />
          </label>
          <p className="hinweis">Bitte keinen echten Namen – ein Spitzname reicht.</p>
          <div className="avatar-wahl">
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
          <div className="knopf-reihe">
            {profile.length > 0 && (
              <button type="button" className="knopf" onClick={() => setNeu(false)}>
                Abbrechen
              </button>
            )}
            <button type="submit" className="knopf haupt" disabled={!name.trim()}>
              Los geht's
            </button>
          </div>
        </form>
      )}
      <p className="profil-sicherung">
        <button type="button" className="knopf klein leise" onClick={onSicherung}>
          💾 Sicherung wiederherstellen
        </button>
      </p>
    </main>
  );
}
