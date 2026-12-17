// React-Hook: Tagesziel, Serie und Abzeichen eines Profils laden. Neu erreichte Abzeichen werden gleich gespeichert.
import { useCallback, useEffect, useState } from 'react';
import { alleArbeiten, module } from './content';
import { besteAbendSerie } from './abendcheck';
import { alleKarten, erledigteAbende, leseAbzeichen, lernzeitEintraege, probeNoten, speichereAbzeichen, type Karte, type Profil } from './db';
import { modulStatus } from './fortschritt';
import { tagIso, wochenTage } from './lernzeit';
import {
  aktualisiereAbzeichen,
  alleGesehen,
  besteSerie,
  serieBis,
  tagesziel,
  ungesehen,
  zeitProTag,
  zielTage,
  type Abzeichen,
  type AbzeichenStand,
  type Serie,
} from './belohnung';

export type Belohnung = {
  /** Tagesziel in Minuten */
  ziel: number;
  heuteMs: number;
  /** Lernzeit Montag bis Sonntag dieser Woche */
  woche: { datum: string; ms: number }[];
  serie: Serie;
  besteSerie: number;
  zielTage: number;
  stand: AbzeichenStand;
  neue: Abzeichen[];
};

/** `neuLaden`: hochzählen, wenn sich etwas geändert hat, das nicht im Profil steht (z. B. Abend-Check fertig). */
export function useBelohnung(profil: Profil, neuLaden = 0) {
  const [b, setB] = useState<Belohnung | null>(null);

  useEffect(() => {
    let aktiv = true;
    (async () => {
      const [eintraege, karten, noten, abende] = await Promise.all([lernzeitEintraege(profil.id), alleKarten(profil.id), probeNoten(profil.id), erledigteAbende(profil.id)]);
      const jetzt = Date.now();
      const heute = tagIso(jetzt);
      const ziel = tagesziel(profil, heute);
      const proTag = zeitProTag(eintraege);
      const tage = zielTage(proTag, (tag) => tagesziel(profil, tag));
      const beste = besteSerie(tage);

      const proModul = new Map<string, Map<string, Karte>>();
      for (const k of karten) {
        if (!proModul.has(k.modulId)) proModul.set(k.modulId, new Map());
        proModul.get(k.modulId)!.set(k.aufgabeId, k);
      }
      const regeln: { fach: string; stand: ReturnType<typeof modulStatus>['regeln'][string] }[] = [];
      const lernstaende: (number | null)[] = [];
      for (const m of module) {
        const s = modulStatus(m, proModul.get(m.id) ?? new Map(), jetzt);
        lernstaende.push(s.lernstand);
        for (const stand of Object.values(s.regeln)) regeln.push({ fach: m.fach, stand });
      }
      const arbeitsNoten = alleArbeiten()
        .map((a) => a.note)
        .filter((n): n is number => typeof n === 'number');

      const alt = leseAbzeichen(profil.id);
      const stand = aktualisiereAbzeichen(
        alt,
        { regeln, module: lernstaende, probeNoten: noten, arbeitsNoten, besteSerie: beste, zielTage: tage.size, besteAbendSerie: besteAbendSerie(abende, profil.stundenplan) },
        jetzt,
      );
      if (Object.keys(stand).length !== Object.keys(alt).length) speichereAbzeichen(profil.id, stand);
      if (!aktiv) return;
      setB({
        ziel,
        heuteMs: proTag.get(heute) ?? 0,
        woche: wochenTage(jetzt).map((datum) => ({ datum, ms: proTag.get(datum) ?? 0 })),
        serie: serieBis(tage, heute),
        besteSerie: beste,
        zielTage: tage.size,
        stand,
        neue: ungesehen(stand),
      });
    })();
    return () => {
      aktiv = false;
    };
  }, [profil, neuLaden]);

  /** Neue Abzeichen als gesehen markieren. */
  const gesehen = useCallback(() => {
    setB((alt) => {
      if (!alt) return alt;
      const stand = alleGesehen(alt.stand);
      speichereAbzeichen(profil.id, stand);
      return { ...alt, stand, neue: [] };
    });
  }, [profil.id]);

  return { belohnung: b, gesehen };
}
