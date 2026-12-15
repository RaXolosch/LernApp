import { useEffect, useState } from 'react';
import { findeModul } from './lib/content';
import { aktivesProfilId, db, setzeAktivesProfil, speicherSichern, type Profil } from './lib/db';
import { Merkzettel } from './screens/Merkzettel';
import { ModulSeite } from './screens/ModulSeite';
import { ProfilWahl } from './screens/ProfilWahl';
import { Runde } from './screens/Runde';
import { Start } from './screens/Start';

type Ansicht = { name: 'start' } | { name: 'modul'; modulId: string } | { name: 'runde'; modulId: string };

export function App() {
  const [profil, setProfil] = useState<Profil | null | undefined>(undefined);
  const [ansicht, setAnsicht] = useState<Ansicht>({ name: 'start' });
  // Merkzettel liegt als Ebene darüber, damit eine laufende Runde erhalten bleibt.
  const [merkzettel, setMerkzettel] = useState<string | null>(null);

  useEffect(() => {
    speicherSichern();
    const id = aktivesProfilId();
    if (id === null) setProfil(null);
    else db.profile.get(id).then((p) => setProfil(p ?? null));
  }, []);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [ansicht, merkzettel]);

  if (profil === undefined) return null;

  if (profil === null) {
    return (
      <ProfilWahl
        onGewaehlt={(p) => {
          setzeAktivesProfil(p.id);
          setProfil(p);
          setAnsicht({ name: 'start' });
        }}
      />
    );
  }

  const modul = ansicht.name !== 'start' ? findeModul(ansicht.modulId) : undefined;
  const merkModul = merkzettel ? findeModul(merkzettel) : undefined;

  let inhalt;
  if (ansicht.name === 'start' || !modul) {
    inhalt = (
      <Start
        profil={profil}
        onModul={(modulId) => setAnsicht({ name: 'modul', modulId })}
        onRunde={(modulId) => setAnsicht({ name: 'runde', modulId })}
        onProfilWechsel={() => {
          setzeAktivesProfil(null);
          setProfil(null);
        }}
      />
    );
  } else if (ansicht.name === 'modul') {
    inhalt = (
      <ModulSeite
        modul={modul}
        profil={profil}
        onRunde={() => setAnsicht({ name: 'runde', modulId: modul.id })}
        onMerkzettel={() => setMerkzettel(modul.id)}
        onZurueck={() => setAnsicht({ name: 'start' })}
      />
    );
  } else {
    inhalt = (
      <Runde
        modul={modul}
        profil={profil}
        onEnde={() => setAnsicht({ name: 'modul', modulId: modul.id })}
        onMerkzettel={() => setMerkzettel(modul.id)}
      />
    );
  }

  return (
    <>
      <div hidden={!!merkModul}>{inhalt}</div>
      {merkModul && <Merkzettel modul={merkModul} onZurueck={() => setMerkzettel(null)} />}
    </>
  );
}
