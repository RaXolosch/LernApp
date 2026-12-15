import { useEffect, useState } from 'react';
import { findeKlassenarbeit, findeModul, module as alleModule } from './lib/content';
import { gruppenAusArbeit, gruppenAusModul } from './lib/probearbeit';
import { aktivesProfilId, db, setzeAktivesProfil, speicherSichern, type Profil } from './lib/db';
import { Merkzettel } from './screens/Merkzettel';
import { ModulSeite } from './screens/ModulSeite';
import { Probearbeit } from './screens/Probearbeit';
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
  | { name: 'spickzettel'; arbeitId: string }
  | { name: 'probe'; quelle: 'modul' | 'arbeit'; id: string };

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

  const probeModul = ansicht.name === 'probe' && ansicht.quelle === 'modul' ? findeModul(ansicht.id) : undefined;
  const probeArbeit = ansicht.name === 'probe' && ansicht.quelle === 'arbeit' ? findeKlassenarbeit(ansicht.id) : undefined;

  let inhalt;
  if (ansicht.name === 'probe' && (probeModul || probeArbeit)) {
    const zurueck = () =>
      setAnsicht(probeModul ? { name: 'modul', modulId: probeModul.id } : { name: 'spickzettel', arbeitId: probeArbeit!.id });
    inhalt = (
      <Probearbeit
        key={`${ansicht.quelle}-${ansicht.id}`}
        titel={probeModul?.titel ?? probeArbeit!.titel}
        fach={probeModul?.fach ?? probeArbeit!.fach}
        gruppen={probeModul ? gruppenAusModul(probeModul) : gruppenAusArbeit(probeArbeit!, alleModule)}
        ziel={`${ansicht.quelle}:${ansicht.id}`}
        profil={profil}
        onEnde={zurueck}
        onFehlerheft={probeModul ? () => setAnsicht({ name: 'runde', modulId: probeModul.id, art: 'fehlerheft' }) : undefined}
      />
    );
  } else if (arbeit) {
    inhalt = (
      <Spickzettel
        arbeit={arbeit}
        profil={profil}
        onProbe={() => setAnsicht({ name: 'probe', quelle: 'arbeit', id: arbeit.id })}
        onZurueck={() => setAnsicht({ name: 'start' })}
      />
    );
  } else if (ansicht.name === 'start' || ansicht.name === 'spickzettel' || ansicht.name === 'probe' || !modul) {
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
        onProbe={() => setAnsicht({ name: 'probe', quelle: 'modul', id: modul.id })}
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
