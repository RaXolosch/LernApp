import { useEffect, useState } from 'react';
import { Icon } from '../components/Icon';
import { ProfilFormular } from '../components/ProfilFormular';
import { PinAbfrage } from '../components/PinFeld';
import { leseSchutz } from '../lib/elternpin';
import { aendereProfil, db, loescheProfil, type Profil } from '../lib/db';
import { schuljahr } from '../lib/profil';
import { Knopf } from '../components/Knopf';
import { NamensEmblem } from '../components/NamensEmblem';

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
      <header className="card hdr">
        <div className="t">
          <div className="cap o ell">Questlog</div>
          <h1 className="ell">Wer lernt heute?</h1>
        </div>
      </header>
      {!neu && (
        <>
          <div className="profil-liste">
            {profile.map((p) => (
              <div key={p.id} className="profil-eintrag">
                <Knopf k="tile" className="pw-kachel" onClick={() => onGewaehlt(p)}>
                  <span className="pw-emblem" aria-hidden="true">
                    <NamensEmblem name={p.name} />
                  </span>
                  <span className="pw-name ell">
                    <span aria-hidden="true">{p.avatar}</span> {p.name}
                  </span>
                  {p.klasse !== undefined && <span className="cap">Klasse {p.klasse}</span>}
                </Knopf>
                <Knopf k="sm nc" aria-label={`${p.name} bearbeiten`} onClick={() => setBearbeiten(p)}>
                  <Icon name="stift" /> Bearbeiten
                </Knopf>
              </div>
            ))}
          </div>
          <div className="row">
            <Knopf k="sm" onClick={() => setNeu(true)}>
              <Icon name="plus" /> Neues Profil
            </Knopf>
          </div>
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
