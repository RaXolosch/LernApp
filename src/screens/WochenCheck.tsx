// Wochen-Check (Grundschule): eine kurze Probe über die Module, die in den letzten 7 Tagen geübt wurden – mit Sternen statt Note.
import { useEffect, useState } from 'react';
import { sichtbareModule } from '../lib/content';
import { alleAntworten, type Profil } from '../lib/db';
import { gruppenAusModulen } from '../lib/probearbeit';
import { wochenModule, wochenSchluessel } from '../lib/wochencheck';
import type { Modul } from '../lib/types';
import { Probearbeit } from './Probearbeit';

type Props = { profil: Profil; onEnde: () => void };

export function WochenCheck({ profil, onEnde }: Props) {
  const [module, setModule] = useState<Modul[] | null>(null);

  useEffect(() => {
    void alleAntworten(profil.id).then((antworten) => setModule(wochenModule(antworten, sichtbareModule(), Date.now()).module));
  }, [profil.id]);

  if (!module) return null;
  const faecher = [...new Set(module.map((m) => m.fach))];
  return (
    <Probearbeit
      titel="Diese Woche"
      fach={faecher.length === 1 ? faecher[0] : 'Mathe'}
      gruppen={gruppenAusModulen(module)}
      ziel={`woche:${wochenSchluessel(Date.now())}`}
      profil={profil}
      onEnde={onEnde}
      wochenCheck
    />
  );
}
