// Fragen und Stand für Allgemeinwissen laden (Logik in wissen.ts).
import { useEffect, useState } from 'react';
import grundschule from '../wissen/grundschule.json';
import sekundarstufe from '../wissen/sekundarstufe.json';
import { leiterRekord, wissenStand, type Profil } from './db';
import { istGrundschule } from './profil';
import type { FragenStand, WissensFrage } from './wissen';

export const wissensPoolFuer = (gs: boolean) => (gs ? grundschule : sekundarstufe) as WissensFrage[];

export function wissensPool(profil: Profil): WissensFrage[] {
  return wissensPoolFuer(istGrundschule(profil));
}

export type WissenStand = { stand: Map<string, FragenStand>; rekord: number };

export async function ladeWissen(profilId: number): Promise<WissenStand> {
  const [stand, rekord] = await Promise.all([wissenStand(profilId), leiterRekord(profilId)]);
  return { stand, rekord };
}

/** neu hochzählen, um neu zu laden */
export function useWissen(profilId: number, neu = 0): WissenStand | null {
  const [wissen, setWissen] = useState<WissenStand | null>(null);
  useEffect(() => {
    let aktiv = true;
    void ladeWissen(profilId).then((w) => aktiv && setWissen(w));
    return () => {
      aktiv = false;
    };
  }, [profilId, neu]);
  return wissen;
}
