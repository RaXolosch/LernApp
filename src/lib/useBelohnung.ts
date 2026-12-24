// Tagesziel, Serie und Abzeichen eines Profils laden. Neu erreichte Abzeichen werden gleich gespeichert
// und an die Freischalt-Animation gemeldet (freischalten.ts).
import { useEffect, useState } from 'react';
import { istGrundschule } from './profil';
import { alleArbeiten, module, sichtbareModule } from './content';
import { besteAbendSerie } from './abendcheck';
import { abzeichenFuer, aktualisiere, berechneWerte, ungezeigt, type Abzeichen, type AbzeichenStand, type Werte } from './abzeichen';
import { alleAntworten, alleKarten, db, erledigteAbende, leseAbzeichen, lernzeitEintraege, probearbeitenVon, speichereAbzeichen, type Karte, type Profil } from './db';
import { istSchulfrei } from './ferien';
import { kapitelGeschafft } from './lektionen';
import { modulStatus } from './fortschritt';
import { tagIso, wochenTage } from './lernzeit';
import { besteSerie, serieBis, tagesziel, zeitProTag, zielTage, type Serie } from './belohnung';
import { zaehlbareSiege } from './schaetzen';
import { meldeFreischaltungen } from './freischalten';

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
  liste: Abzeichen[];
  werte: Werte;
};

/** Alles laden, Abzeichen aktualisieren und speichern. Neue (noch nicht gezeigte) werden gemeldet. */
export async function ladeBelohnung(profil: Profil): Promise<Belohnung> {
  const [eintraege, karten, probe, abende, antworten, runden, wissen, duelle] = await Promise.all([
    lernzeitEintraege(profil.id),
    alleKarten(profil.id),
    probearbeitenVon(profil.id),
    erledigteAbende(profil.id),
    alleAntworten(profil.id),
    db.runden.where('profilId').equals(profil.id).toArray(),
    db.wissen.where('profilId').equals(profil.id).toArray(),
    db.duelle.where('profilId').equals(profil.id).toArray(),
  ]);
  const jetzt = Date.now();
  const heute = tagIso(jetzt);
  const frei = (tag: string) => istSchulfrei(tag, profil.bundesland);
  const proTag = zeitProTag(eintraege);
  const tage = zielTage(proTag, (tag) => tagesziel(profil, tag));

  const sichtbar = sichtbareModule();
  const proModul = new Map<string, Map<string, Karte>>();
  for (const k of karten) {
    if (!proModul.has(k.modulId)) proModul.set(k.modulId, new Map());
    proModul.get(k.modulId)!.set(k.aufgabeId, k);
  }
  const gemeistert = sichtbar.filter((m) => (m.kapitel === undefined || kapitelGeschafft(m)) && (modulStatus(m, proModul.get(m.id) ?? new Map(), jetzt).lernstand ?? 0) >= 0.9).length;

  const alt = leseAbzeichen(profil.id);
  const werte = berechneWerte({
    jetzt,
    alteRundenBis: alt._v2?.zeit ?? jetzt,
    bundesland: profil.bundesland,
    geburtstag: profil.geburtstag,
    stundenplan: profil.stundenplan,
    antworten,
    runden,
    lernzeit: eintraege,
    probe,
    kartenFaecher: karten.map((k) => k.fach),
    arbeiten: alleArbeiten().map((a) => ({ id: a.id, fach: a.fach, datum: a.datum, module: a.module, regeln: a.themen.flatMap((t) => t.regeln), note: a.note })),
    modulFach: Object.fromEntries(module.map((m) => [m.id, m.fach])),
    gemeisterteThemen: gemeistert,
    zielTage: tage,
    besteAbendSerie: besteAbendSerie(abende, profil.stundenplan, profil.bundesland),
    wissenRichtig: wissen.reduce((s, w) => s + w.richtig, 0),
    duellSiege: zaehlbareSiege(duelle),
  });
  const liste = abzeichenFuer(
    [...new Set(sichtbar.map((m) => m.fach))],
    sichtbar.map((m) => m.id),
    istGrundschule(profil),
  );

  const stand = aktualisiere(alt, liste, werte, jetzt);
  if (JSON.stringify(stand) !== JSON.stringify(alt)) speichereAbzeichen(profil.id, stand);
  const neu = ungezeigt(stand, liste);
  if (neu.length) meldeFreischaltungen(profil.id, neu);

  return {
    ziel: tagesziel(profil, heute),
    heuteMs: proTag.get(heute) ?? 0,
    woche: wochenTage(jetzt).map((datum) => ({ datum, ms: proTag.get(datum) ?? 0 })),
    serie: serieBis(tage, heute, frei),
    besteSerie: besteSerie(tage, frei),
    zielTage: tage.size,
    stand,
    liste,
    werte,
  };
}

/** `neuLaden`: hochzählen, wenn sich etwas geändert hat, das nicht im Profil steht (z. B. Abend-Check fertig). */
export function useBelohnung(profil: Profil, neuLaden = 0) {
  const [b, setB] = useState<Belohnung | null>(null);
  useEffect(() => {
    let aktiv = true;
    ladeBelohnung(profil).then((x) => {
      if (aktiv) setB(x);
    });
    return () => {
      aktiv = false;
    };
  }, [profil, neuLaden]);
  return { belohnung: b };
}
