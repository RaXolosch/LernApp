import { useEffect, useState } from 'react';
import { FreischaltSchicht } from './components/Freischalten';
import { WochenCheck } from './screens/WochenCheck';
import { themaFuerProfil } from './lib/thema';
import type { Freischaltung } from './lib/abzeichen';
import { findeKlassenarbeit, findeModul, kursFuer, module as alleModule } from './lib/content';
import { gruppenAusArbeit, gruppenAusModul } from './lib/probearbeit';
import { aendereProfil, aktivesProfilId, db, ladeProfilDaten, ordneDateiArbeitenZu, setzeAktivesProfil, speicherSichern, type Profil } from './lib/db';
import { angabenVollstaendig, istGrundschule, schuljahr } from './lib/profil';
import { ProfilFormular } from './components/ProfilFormular';
import { Kalender } from './screens/Kalender';
import { Merkzettel } from './screens/Merkzettel';
import { ModulSeite } from './screens/ModulSeite';
import { Probearbeit } from './screens/Probearbeit';
import { ProfilWahl } from './screens/ProfilWahl';
import { Runde, type RundenArt } from './screens/Runde';
import { Spickzettel } from './screens/Spickzettel';
import { Start } from './screens/Start';
import { Statistik } from './screens/Statistik';
import { Noten } from './screens/Noten';
import { Datensicherung } from './screens/Datensicherung';
import { Uebungsblatt } from './screens/Uebungsblatt';
import { AbzeichenSeite } from './screens/Abzeichen';
import { Eltern } from './screens/Eltern';
import { StundenplanSeite } from './screens/Stundenplan';
import { Lernzettel } from './screens/Lernzettel';
import { AlleFaecher } from './screens/AlleFaecher';
import { TageszielGeschafft } from './screens/TageszielGeschafft';
import { TicketSeite } from './screens/TicketSeite';
import { WissensLeiter } from './screens/WissensLeiter';
import { Duell } from './screens/Duell';
import { SchaetzSpiel } from './screens/SchaetzSpiel';
import { StaatenKarte } from './screens/StaatenKarte';
import { Lektion } from './screens/Lektion';
import { Reisepass } from './screens/Reisepass';
import { lektionOffen } from './lib/lektionen';
import { tageszielFaellig } from './lib/useTagesziel';

type Ansicht =
  | { name: 'start' }
  | { name: 'kalender' }
  | { name: 'faecher' }
  | { name: 'statistik' }
  | { name: 'noten' }
  | { name: 'abzeichen'; ankunft?: Freischaltung; modulIds?: string[] }
  | { name: 'eltern' }
  | { name: 'ticket' }
  | { name: 'stundenplan' }
  | { name: 'sicherung' }
  | { name: 'lernzettel'; arbeitId?: string }
  | { name: 'modul'; modulId: string }
  | { name: 'runde'; modulId: string; art: RundenArt; regel?: string }
  | { name: 'tagesplan'; arbeitId: string }
  | { name: 'thema'; arbeitId: string; thema: number }
  | { name: 'blatt'; modulId: string }
  | { name: 'spickzettel'; arbeitId: string }
  | { name: 'probe'; quelle: 'modul' | 'arbeit'; id: string }
  | { name: 'lektion'; modulId: string; regelId: string }
  | { name: 'wochencheck' }
  | { name: 'leiter' }
  | { name: 'duell' }
  | { name: 'schaetzen' }
  | { name: 'staatenkarte'; modulId: string }
  | { name: 'check'; modulId: string }
  | { name: 'tagesziel'; modulIds: string[] };

export function App() {
  const [profil, setProfil] = useState<Profil | null | undefined>(undefined);
  const [ansicht, setAnsicht] = useState<Ansicht>({ name: 'start' });
  // Merkzettel liegt als Ebene darüber, damit eine laufende Runde erhalten bleibt.
  const [merkzettel, setMerkzettel] = useState<string | null>(null);
  // Datensicherung ohne Profil (z. B. auf einem neuen Gerät wiederherstellen)
  const [sicherungOhneProfil, setSicherungOhneProfil] = useState(false);

  useEffect(() => {
    speicherSichern();
    (async () => {
      await ordneDateiArbeitenZu();
      const id = aktivesProfilId();
      const p = id === null ? undefined : await db.profile.get(id);
      if (p) await ladeProfilDaten(p.id);
      setProfil(p ?? null);
    })();
  }, []);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [ansicht, merkzettel]);

  // Grundschul-Modus: etwas größere Schrift bei den Aufgaben (styles in seiten.css, html.gs)
  useEffect(() => {
    document.documentElement.classList.toggle('gs', istGrundschule(profil));
  }, [profil]);

  if (profil === undefined) return null;

  if (profil === null) {
    if (sicherungOhneProfil) return <Datensicherung onZurueck={() => setSicherungOhneProfil(false)} />;
    return (
      <ProfilWahl
        onSicherung={() => setSicherungOhneProfil(true)}
        onGewaehlt={async (p) => {
          await ladeProfilDaten(p.id);
          setzeAktivesProfil(p.id);
          themaFuerProfil(p.id);
          setProfil(p);
          setAnsicht({ name: 'start' });
        }}
      />
    );
  }

  const profilAendern = async (p: Profil) => {
    await aendereProfil(p);
    await ladeProfilDaten(p.id);
    setProfil(p);
  };

  // Ältere Profile: Klasse, Schulform und Bundesland einmal nachfragen
  if (!angabenVollstaendig(profil)) {
    return (
      <main className="seite schmal">
        <ProfilFormular
          titel={`Hallo ${profil.avatar} ${profil.name}! Kurze Frage:`}
          hinweis="In welche Klasse gehst du? Dann zeigt die App nur deine Themen."
          start={profil}
          knopf="Fertig"
          onSpeichern={(w) => profilAendern({ ...profil, ...w, schuljahr: schuljahr(Date.now()) })}
        />
      </main>
    );
  }

  const modul = 'modulId' in ansicht ? findeModul(ansicht.modulId) : undefined;
  const arbeit = ansicht.name === 'spickzettel' ? findeKlassenarbeit(ansicht.arbeitId) : undefined;
  const merkModul = merkzettel ? findeModul(merkzettel) : undefined;

  const probeModul = ansicht.name === 'probe' && ansicht.quelle === 'modul' ? findeModul(ansicht.id) : undefined;
  const probeArbeit = ansicht.name === 'probe' && ansicht.quelle === 'arbeit' ? findeKlassenarbeit(ansicht.id) : undefined;

  const zumTicket = () => setAnsicht({ name: 'ticket' });
  const feiern = (modulIds: string[]) => setAnsicht({ name: 'tagesziel', modulIds });
  /** Nach einer Probearbeit oder einem neuen Abzeichen: erst die Tagesziel-Feier, wenn sie heute noch aussteht. */
  const nachProbe = (danach: Ansicht, modulIds: string[] = []) =>
    void tageszielFaellig(profil).then((ja) => {
      if (ja) feiern(modulIds);
      else setAnsicht(danach);
    });

  const kurs = modul?.kapitel !== undefined ? kursFuer(modul.fach) : undefined;
  const lektion = ansicht.name === 'lektion' && modul && lektionOffen(modul, ansicht.regelId) ? modul.regeln.find((r) => r.id === ansicht.regelId) : undefined;

  let inhalt;
  if (ansicht.name === 'tagesziel') {
    inhalt = <TageszielGeschafft profil={profil} modulIds={ansicht.modulIds} onLos={setAnsicht} onTicket={zumTicket} onFertig={() => setAnsicht({ name: 'start' })} />;
  } else if (ansicht.name === 'ticket') {
    inhalt = <TicketSeite profil={profil} onZurueck={() => setAnsicht({ name: 'start' })} />;
  } else if (ansicht.name === 'lernzettel') {
    inhalt = (
      <Lernzettel
        key={ansicht.arbeitId ?? ''}
        profil={profil}
        arbeitId={ansicht.arbeitId}
        onModul={(modulId) => setAnsicht({ name: 'modul', modulId })}
        onZurueck={() => setAnsicht(ansicht.arbeitId ? { name: 'kalender' } : { name: 'start' })}
      />
    );
  } else if (ansicht.name === 'faecher') {
    inhalt = <AlleFaecher profil={profil} onModul={(modulId) => setAnsicht({ name: 'modul', modulId })} onZurueck={() => setAnsicht({ name: 'start' })} />;
  } else if (ansicht.name === 'sicherung') {
    inhalt = <Datensicherung onZurueck={() => setAnsicht({ name: 'start' })} />;
  } else if (ansicht.name === 'stundenplan') {
    inhalt = <StundenplanSeite profil={profil} onProfilAendern={profilAendern} onZurueck={() => setAnsicht({ name: 'start' })} />;
  } else if (ansicht.name === 'eltern') {
    inhalt = <Eltern profil={profil} onSicherung={() => setAnsicht({ name: 'sicherung' })} onZurueck={() => setAnsicht({ name: 'start' })} onProfilAendern={profilAendern} />;
  } else if (ansicht.name === 'abzeichen') {
    inhalt = <AbzeichenSeite key={ansicht.ankunft?.id ?? ''} profil={profil} ankunft={ansicht.ankunft} onZurueck={() => (ansicht.ankunft ? nachProbe({ name: 'start' }, ansicht.modulIds) : setAnsicht({ name: 'start' }))} />;
  } else if (ansicht.name === 'noten') {
    inhalt = <Noten profil={profil} onZurueck={() => setAnsicht({ name: 'start' })} />;
  } else if (ansicht.name === 'statistik') {
    inhalt = <Statistik profil={profil} onUeben={(modulId, regel) => setAnsicht({ name: 'runde', modulId, art: 'normal', regel })} onZurueck={() => setAnsicht({ name: 'start' })} />;
  } else if (ansicht.name === 'kalender') {
    inhalt = (
      <Kalender
        profil={profil}
        onSpickzettel={(arbeitId) => setAnsicht({ name: 'spickzettel', arbeitId })}
        onFoto={(arbeitId) => setAnsicht({ name: 'lernzettel', arbeitId })}
        onZurueck={() => setAnsicht({ name: 'start' })}
      />
    );
  } else if (ansicht.name === 'leiter') {
    inhalt = <WissensLeiter profil={profil} onEnde={() => nachProbe({ name: 'start' })} />;
  } else if (ansicht.name === 'duell') {
    inhalt = <Duell profil={profil} onEnde={() => setAnsicht({ name: 'start' })} />;
  } else if (ansicht.name === 'schaetzen') {
    inhalt = <SchaetzSpiel profil={profil} onEnde={() => nachProbe({ name: 'start' })} />;
  } else if (ansicht.name === 'staatenkarte') {
    inhalt = <StaatenKarte profil={profil} onEnde={() => nachProbe({ name: 'modul', modulId: ansicht.modulId })} />;
  } else if (ansicht.name === 'wochencheck') {
    inhalt = <WochenCheck profil={profil} onEnde={() => nachProbe({ name: 'start' })} />;
  } else if (ansicht.name === 'check' && modul?.check) {
    inhalt = (
      <Probearbeit
        key={modul.id}
        titel={modul.titel}
        fach={modul.fach}
        gruppen={gruppenAusModul(modul)}
        ziel={`check:${modul.id}`}
        profil={profil}
        wochenCheck
        check={{ name: 'Check', laenge: modul.check }}
        onEnde={() => nachProbe({ name: 'modul', modulId: modul.id })}
        onFehlerheft={() => setAnsicht({ name: 'runde', modulId: modul.id, art: 'fehlerheft' })}
      />
    );
  } else if (ansicht.name === 'probe' && (probeModul || probeArbeit)) {
    const zurueck = () =>
      nachProbe(probeModul ? { name: 'modul', modulId: probeModul.id } : { name: 'spickzettel', arbeitId: probeArbeit!.id });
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
  } else if (ansicht.name === 'thema' && findeKlassenarbeit(ansicht.arbeitId)?.themen[ansicht.thema]) {
    const a = findeKlassenarbeit(ansicht.arbeitId)!;
    inhalt = (
      <Runde
        key={`thema-${a.id}-${ansicht.thema}`}
        quelle={{ art: 'thema', arbeit: a, thema: a.themen[ansicht.thema] }}
        profil={profil}
        onEnde={() => setAnsicht({ name: 'spickzettel', arbeitId: a.id })}
        onMerkzettel={setMerkzettel}
        onTagesziel={feiern}
        onTicket={zumTicket}
      />
    );
  } else if (ansicht.name === 'tagesplan' && findeKlassenarbeit(ansicht.arbeitId)) {
    inhalt = (
      <Runde
        key={`tagesplan-${ansicht.arbeitId}`}
        quelle={{ art: 'tagesplan', arbeit: findeKlassenarbeit(ansicht.arbeitId)! }}
        profil={profil}
        onEnde={() => setAnsicht({ name: 'start' })}
        onMerkzettel={setMerkzettel}
        onTagesziel={feiern}
        onTicket={zumTicket}
      />
    );
  } else if (arbeit) {
    inhalt = (
      <Spickzettel
        arbeit={arbeit}
        profil={profil}
        onProbe={() => setAnsicht({ name: 'probe', quelle: 'arbeit', id: arbeit.id })}
        onTagesplan={() => setAnsicht({ name: 'tagesplan', arbeitId: arbeit.id })}
        onThema={(i) => setAnsicht({ name: 'thema', arbeitId: arbeit.id, thema: i })}
        onZurueck={() => setAnsicht({ name: 'start' })}
      />
    );
  } else if (ansicht.name === 'start' || ansicht.name === 'spickzettel' || ansicht.name === 'probe' || ansicht.name === 'check' || ansicht.name === 'tagesplan' || ansicht.name === 'thema' || !modul) {
    inhalt = (
      <Start
        profil={profil}
        onModul={(modulId) => setAnsicht({ name: 'modul', modulId })}
        onRunde={(modulId) => setAnsicht({ name: 'runde', modulId, art: 'normal' })}
        onSpickzettel={(arbeitId) => setAnsicht({ name: 'spickzettel', arbeitId })}
        onTagesplan={(arbeitId) => setAnsicht({ name: 'tagesplan', arbeitId })}
        onProbe={(arbeitId) => setAnsicht({ name: 'probe', quelle: 'arbeit', id: arbeitId })}
        onKalender={() => setAnsicht({ name: 'kalender' })}
        onStatistik={() => setAnsicht({ name: 'statistik' })}
        onNoten={() => setAnsicht({ name: 'noten' })}
        onAbzeichen={() => setAnsicht({ name: 'abzeichen' })}
        onTicket={zumTicket}
        onEltern={() => setAnsicht({ name: 'eltern' })}
        onStundenplan={() => setAnsicht({ name: 'stundenplan' })}
        onSicherung={() => setAnsicht({ name: 'sicherung' })}
        onLernzettel={() => setAnsicht({ name: 'lernzettel' })}
        onAlleFaecher={() => setAnsicht({ name: 'faecher' })}
        onLeiter={() => setAnsicht({ name: 'leiter' })}
        onDuell={() => setAnsicht({ name: 'duell' })}
        onSchaetzen={() => setAnsicht({ name: 'schaetzen' })}
        onWochenCheck={istGrundschule(profil) ? () => setAnsicht({ name: 'wochencheck' }) : undefined}
        onProfilAendern={profilAendern}
        onProfilWechsel={() => {
          setzeAktivesProfil(null);
          themaFuerProfil(null);
          setProfil(null);
        }}
      />
    );
  } else if (lektion) {
    inhalt = (
      <Lektion
        key={`${modul.id}-${lektion.id}`}
        modul={modul}
        regel={lektion}
        profil={profil}
        onNaechste={(regelId) => nachProbe({ name: 'lektion', modulId: modul.id, regelId }, [modul.id])}
        onEnde={() => nachProbe({ name: 'modul', modulId: modul.id }, [modul.id])}
      />
    );
  } else if (kurs && (ansicht.name === 'modul' || ansicht.name === 'lektion')) {
    inhalt = (
      <Reisepass
        kurs={kurs}
        modulId={modul.id}
        profil={profil}
        onLektion={(modulId, regelId) => setAnsicht({ name: 'lektion', modulId, regelId })}
        onUeben={(modulId) => setAnsicht({ name: 'runde', modulId, art: 'normal' })}
        onQuiz={(modulId) => setAnsicht({ name: 'check', modulId })}
        onKarte={() => setAnsicht({ name: 'staatenkarte', modulId: modul.id })}
        onZurueck={() => setAnsicht({ name: 'start' })}
      />
    );
  } else if (ansicht.name === 'modul' || ansicht.name === 'lektion') {
    inhalt = (
      <ModulSeite
        modul={modul}
        profil={profil}
        onRunde={() => setAnsicht({ name: 'runde', modulId: modul.id, art: 'normal' })}
        onFehlerheft={() => setAnsicht({ name: 'runde', modulId: modul.id, art: 'fehlerheft' })}
        onRegel={(regel) => setAnsicht({ name: 'runde', modulId: modul.id, art: 'normal', regel })}
        onBlatt={() => setAnsicht({ name: 'blatt', modulId: modul.id })}
        onProbe={() => setAnsicht({ name: 'probe', quelle: 'modul', id: modul.id })}
        onCheck={() => setAnsicht({ name: 'check', modulId: modul.id })}
        onMerkzettel={() => setMerkzettel(modul.id)}
        onZurueck={() => setAnsicht({ name: 'start' })}
      />
    );
  } else if (ansicht.name === 'blatt') {
    inhalt = <Uebungsblatt modul={modul} profil={profil} onZurueck={() => setAnsicht({ name: 'modul', modulId: modul.id })} />;
  } else {
    inhalt = (
      <Runde
        key={`${modul.id}-${ansicht.art}-${ansicht.regel ?? ''}`}
        quelle={ansicht.regel ? { art: 'regel', modul, regel: ansicht.regel } : { art: ansicht.art, modul }}
        profil={profil}
        onEnde={() => setAnsicht({ name: 'modul', modulId: modul.id })}
        onMerkzettel={setMerkzettel}
        onTagesziel={feiern}
        onTicket={zumTicket}
      />
    );
  }

  return (
    <>
      <div hidden={!!merkModul}>{inhalt}</div>
      {merkModul && <Merkzettel modul={merkModul} onZurueck={() => setMerkzettel(null)} />}
      <FreischaltSchicht
        profilId={profil.id}
        onVitrine={(letzte) => {
          setMerkzettel(null);
          setAnsicht({ name: 'abzeichen', ankunft: letzte, modulIds: 'modulId' in ansicht ? [ansicht.modulId] : undefined });
        }}
      />
    </>
  );
}
