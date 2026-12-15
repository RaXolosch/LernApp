import { useEffect, useState } from 'react';
import { findeKlassenarbeit, findeModul } from './lib/content';
import { aktivesProfilId, db, setzeAktivesProfil, speicherSichern, type Profil } from './lib/db';
import { Merkzettel } from './screens/Merkzettel';
import { ModulSeite } from './screens/ModulSeite';
import { ProfilWahl } from './screens/ProfilWahl';
import { Runde, type RundenArt } from './screens/Runde';
import { Spickzettel } from './screens/Spickzettel';
import { Start } from './screens/Start';
import { Uebungsblatt } from './screens/Uebungsblatt';

type Ansicht =
  | { name: 'start' }
  | { name: 'modul'; modulId: string }
  | { name: 'runde'; modulId: string; art: RundenArt }
  | { name: 'blatt'; modulId: string }
  | { name: 'spickzettel'; arbeitId: string };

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

  const modul = 'modulId' in ansicht ? findeModul(ansicht.modulId) : undefined;
  const arbeit = ansicht.name === 'spickzettel' ? findeKlassenarbeit(ansicht.arbeitId) : undefined;
  const merkModul = merkzettel ? findeModul(merkzettel) : undefined;

  let inhalt;
  if (arbeit) {
    inhalt = <Spickzettel arbeit={arbeit} profil={profil} onZurueck={() => setAnsicht({ name: 'start' })} />;
  } else if (ansicht.name === 'start' || ansicht.name === 'spickzettel' || !modul) {
    inhalt = (
      <Start
        profil={profil}
        onModul={(modulId) => setAnsicht({ name: 'modul', modulId })}
        onRunde={(modulId) => setAnsicht({ name: 'runde', modulId, art: 'normal' })}
        onSpickzettel={(arbeitId) => setAnsicht({ name: 'spickzettel', arbeitId })}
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
        onRunde={() => setAnsicht({ name: 'runde', modulId: modul.id, art: 'normal' })}
        onFehlerheft={() => setAnsicht({ name: 'runde', modulId: modul.id, art: 'fehlerheft' })}
        onBlatt={() => setAnsicht({ name: 'blatt', modulId: modul.id })}
        onMerkzettel={() => setMerkzettel(modul.id)}
        onZurueck={() => setAnsicht({ name: 'start' })}
      />
    );
  } else if (ansicht.name === 'blatt') {
    inhalt = <Uebungsblatt modul={modul} profil={profil} onZurueck={() => setAnsicht({ name: 'modul', modulId: modul.id })} />;
  } else {
    inhalt = (
      <Runde
        key={`${modul.id}-${ansicht.art}`}
        modul={modul}
        profil={profil}
        art={ansicht.art}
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
