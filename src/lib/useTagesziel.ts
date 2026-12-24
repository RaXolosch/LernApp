// Alles für den Bildschirm „Tagesziel geschafft“ laden (Logik in tagesziel.ts).
import { fortschritt, type Abzeichen } from './abzeichen';
import { tagesziel, zeitProTag, zielTage } from './belohnung';
import { buecherFuer, alleArbeiten, kurse, findeModul, module as alleModule, sichtbareModule } from './content';
import { alleAntworten, alleKarten, lernzeitAm, lernzeitEintraege, probearbeitenVon, type Karte, type Profil } from './db';
import { modulStatus } from './fortschritt';
import { leseSeiten, moduleAusTreffern, themenFuerSeiten, wochenplanAktiv } from './buecher';
import { RUNDEN_LAENGE, RUNDEN_LAENGE_GRUNDSCHULE } from './lernkartei';
import { naechsteLektion } from './lektionen';
import { tageBis } from './klassenarbeit';
import { tagIso } from './lernzeit';
import { gruppenAusArbeit } from './probearbeit';
import { istGrundschule } from './profil';
import { countdownSichtbar, countdownText, kartenSchluessel, themenStand, type KartenAlle } from './tagesplan';
import { feierFaellig, letzteSieben, quote, vorschlaege, zuletztGezeigt, type Lage } from './tagesziel';
import { ladeBelohnung } from './useBelohnung';
import type { Modul } from './types';
import { wochenSchluessel } from './wochencheck';

const TAG = 86_400_000;

/** Soll der Bildschirm jetzt kommen? (Ziel erreicht, heute noch nicht gezeigt) */
export async function tageszielFaellig(profil: Profil): Promise<boolean> {
  const heute = tagIso(Date.now());
  return feierFaellig(await lernzeitAm(profil.id, heute), tagesziel(profil, heute), zuletztGezeigt(profil.id), heute);
}

/** Abzeichen, die eine einzige weitere Runde bringt. */
const MIT_EINER_RUNDE: Record<string, string> = {
  doppelschicht: 'Noch eine Runde heute und das Abzeichen gehört dir',
  lernlegende: 'Noch eine Runde, dann hast du 100 geschafft',
};

export type TageszielDaten = Awaited<ReturnType<typeof ladeTagesziel>>;

/** modulIds: Themen der Runde, die gerade zu Ende ist (leer nach einer Probearbeit). */
export async function ladeTagesziel(profil: Profil, modulIds: string[]) {
  const jetzt = Date.now();
  const heute = tagIso(jetzt);
  const belohnung = await ladeBelohnung(profil);
  const [eintraege, antworten, karten, proben] = await Promise.all([lernzeitEintraege(profil.id), alleAntworten(profil.id), alleKarten(profil.id), probearbeitenVon(profil.id)]);

  const proModul = new Map<string, Map<string, Karte>>();
  const kartenAlle: KartenAlle = new Map();
  for (const k of karten) {
    if (!proModul.has(k.modulId)) proModul.set(k.modulId, new Map());
    proModul.get(k.modulId)!.set(k.aufgabeId, k);
    kartenAlle.set(kartenSchluessel(k.modulId, k.aufgabeId), k);
  }
  const stand = (m: Modul) => modulStatus(m, proModul.get(m.id) ?? new Map(), jetzt);
  const info = (m: Modul) => ({ modulId: m.id, titel: m.titel, fach: m.fach });
  const sichtbar = sichtbareModule().map((m) => ({ m, s: stand(m) }));
  const zuletzt = modulIds.map((id) => findeModul(id)).filter((m): m is Modul => !!m);
  const grundschule = istGrundschule(profil);
  const laenge = grundschule ? RUNDEN_LAENGE_GRUNDSCHULE : RUNDEN_LAENGE;
  const lage: Lage = {};

  const mitFehlern = zuletzt.map((m) => ({ m, n: stand(m).fehler })).sort((a, b) => b.n - a.n)[0];
  if (mitFehlern && mitFehlern.n > 0) lage.fehler = { ...info(mitFehlern.m), anzahl: Math.min(mitFehlern.n, laenge) };

  if (grundschule) {
    lage.wochenCheck = !proben.some((p) => p.ziel === `woche:${wochenSchluessel(jetzt)}`);
  } else {
    const arbeit = alleArbeiten().find((a) => countdownSichtbar(a, jetzt) && gruppenAusArbeit(a, alleModule).some((g) => g.aufgaben.length > 0));
    if (arbeit) {
      const themen = themenStand(arbeit, alleModule, kartenAlle, jetzt).filter((t) => t.dringlichkeit >= 0);
      const sicher = themen.reduce((s, t) => s + t.sicherheit, 0) / Math.max(1, themen.length);
      lage.arbeit = { id: arbeit.id, fach: arbeit.fach, wann: countdownText(tageBis(arbeit.datum, jetzt)), stand: Math.round(sicher * 100) };
    }
  }

  for (const kurs of kurse) {
    const naechste = naechsteLektion(kurs, sichtbareModule());
    if (!naechste) continue;
    lage.lektion = { modulId: naechste.modul.id, regelId: naechste.regel.id, titel: naechste.regel.titel, kurs: kurs.titel, fach: kurs.fach };
    break;
  }

  // Falsche Karten sind sofort wieder fällig – das Thema mit den Fehlern steht aber schon im ersten Vorschlag
  const faellig = sichtbar.filter((x) => x.s.faellig > 0 && x.m.id !== lage.fehler?.modulId).sort((a, b) => b.s.faellig - a.s.faellig)[0];
  if (faellig) lage.karten = { ...info(faellig.m), anzahl: faellig.s.faellig };

  const rest = (a: Abzeichen) => {
    const [ist, soll] = fortschritt(a, belohnung.stand, belohnung.werte);
    return soll - ist;
  };
  const uebung = zuletzt[0] ?? sichtbar.filter((x) => x.s.lernstand !== null)[0]?.m;
  const nah = belohnung.liste.find((a) => a.id in MIT_EINER_RUNDE && !belohnung.stand[a.id] && rest(a) === 1);
  if (nah && uebung) lage.abzeichen = { name: nah.name, text: MIT_EINER_RUNDE[nah.id], modulId: uebung.id };

  if (profil.wochenplan && wochenplanAktiv(profil.wochenplan.datum, heute)) {
    const id = moduleAusTreffern(themenFuerSeiten(buecherFuer(profil.klasse), leseSeiten(profil.wochenplan.text)))[0];
    const m = id ? findeModul(id) : undefined;
    if (m) lage.woche = info(m);
  }

  const schwach = sichtbar.filter((x) => x.s.lernstand !== null && x.s.lernstand < 0.9).sort((a, b) => a.s.lernstand! - b.s.lernstand!)[0];
  if (schwach) lage.schwach = info(schwach.m);

  const mitternacht = new Date(jetzt).setHours(0, 0, 0, 0);
  const tage = zielTage(zeitProTag(eintraege), (tag) => tagesziel(profil, tag));
  const morgen = belohnung.liste.find((a) => a.gruppe === 'Serie' && !belohnung.stand[a.id] && a.ziel - belohnung.serie.laenge === 1);
  return {
    minuten: Math.floor(belohnung.heuteMs / 60_000),
    ziel: belohnung.ziel,
    quote: quote(antworten, mitternacht, mitternacht + 2 * TAG),
    serie: belohnung.serie.laenge,
    tage: letzteSieben(tage, heute),
    vorschlaege: vorschlaege(lage),
    /** Serien-Abzeichen, das morgen drin ist */
    morgen: morgen?.name,
  };
}
