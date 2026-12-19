import { useEffect, useState } from 'react';
import { Icon } from '../components/Icon';
import { ProfilFormular } from '../components/ProfilFormular';
import { PinAbfrage } from '../components/PinFeld';
import { leseSchutz } from '../lib/elternpin';
import { aendereProfil, db, loescheProfil, type Profil } from '../lib/db';
import { schuljahr } from '../lib/profil';
import { Knopf } from '../components/Knopf';

type Props = { onGewaehlt: (p: Profil) => void; onSicherung: () => void };

export function ProfilWahl({ onGewaehlt, onSicherung }: Props) {
  const [profile, setProfile] = useState<Profil[] | null>(null);
  const [neu, setNeu] = useState(false);
  const [bearbeiten, setBearbeiten] = useState<Profil | null>(null);
  // Löschen braucht die Eltern-PIN (falls festgelegt)
  const [loeschen, setLoeschen] = useState<Profil | null>(null);

  const laden = () =>
    db.profile.toArray().then((p) => {
      setProfile(p);
      if (p.length === 0) setNeu(true);
    });

  useEffect(() => {
    void laden();
  }, []);

  if (profile === null) return null;

  if (loeschen) {
    return (
      <main className="seite c-seite schmal">
        <PinAbfrage
          titel={`${loeschen.name} löschen`}
          hinweis="Zum Löschen eines Profils bitte die Eltern-PIN eingeben."
          onOk={async () => {
            await loescheProfil(loeschen.id);
            setLoeschen(null);
            setBearbeiten(null);
            await laden();
          }}
          onAbbrechen={() => setLoeschen(null)}
        />
      </main>
    );
  }

  if (bearbeiten) {
    return (
      <main className="seite c-seite schmal">
        <ProfilFormular
          key={bearbeiten.id}
          titel={`${bearbeiten.avatar} ${bearbeiten.name} bearbeiten`}
          start={bearbeiten}
          knopf="Speichern"
          onSpeichern={async (w) => {
            const klasseNeu = w.klasse !== bearbeiten.klasse;
            await aendereProfil({ ...bearbeiten, ...w, schuljahr: klasseNeu ? schuljahr(Date.now()) : bearbeiten.schuljahr });
            setBearbeiten(null);
            await laden();
          }}
          onAbbrechen={() => setBearbeiten(null)}
          onLoeschen={async () => {
            if (leseSchutz()) return setLoeschen(bearbeiten);
            await loescheProfil(bearbeiten.id);
            setBearbeiten(null);
            await laden();
          }}
        />
      </main>
    );
  }

  return (
    <main className="seite c-seite schmal profil-seite">
      <header className="c-kopf-text">
        <span className="c-label">Lern-App</span>
        <h1 className="c-seiten-titel">Wer lernt heute?</h1>
      </header>
      {!neu && (
        <>
          <div className="profil-liste">
            {profile.map((p) => (
              <div key={p.id} className="profil-eintrag">
                <button type="button" className="profil-karte" onClick={() => onGewaehlt(p)}>
                  <span className="avatar">{p.avatar}</span>
                  <span className="profil-name">{p.name}</span>
                  {p.klasse !== undefined && <span className="c-label">Klasse {p.klasse}</span>}
                </button>
                <Knopf type="button" k="nc" className="profil-bearbeiten" aria-label={`${p.name} bearbeiten`} onClick={() => setBearbeiten(p)}>
                  Bearbeiten
                </Knopf>
              </div>
            ))}
          </div>
          <Knopf type="button" className="profil-neu" onClick={() => setNeu(true)}>
            + Neues Profil
          </Knopf>
        </>
      )}
      {neu && (
        <ProfilFormular
          titel="Neues Profil"
          hinweis="Die Klasse bestimmt, welche Themen du siehst."
          knopf="Los geht's"
          onSpeichern={async (w) => {
            const id = await db.profile.add({ ...w, erstellt: Date.now(), schuljahr: schuljahr(Date.now()) } as Profil);
            const p = await db.profile.get(id);
            if (p) onGewaehlt(p);
          }}
          onAbbrechen={profile.length > 0 ? () => setNeu(false) : undefined}
        />
      )}
      <p className="profil-sicherung">
        <Knopf type="button" k="nc" onClick={onSicherung}>
          <Icon name="speichern" groesse={18} /> Sicherung wiederherstellen
        </Knopf>
      </p>
    </main>
  );
}
