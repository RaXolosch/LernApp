// Tagesplan bis zur Klassenarbeit: jeden Tag eine Runde, Schwerpunkt auf den schwachen Themen.
// Reine Logik ohne Datenbank, damit sie sich leicht testen lässt.
import { istVorbei, tageBis } from './klassenarbeit.ts';
import { waehleAufgaben, type KartenZustand } from './lernkartei.ts';
import type { Aufgabe, Klassenarbeit, Modul, SpickThema } from './types.ts';
import { mischen } from './zufall.ts';
import { sichtbar } from './ausgeblendet.ts';

/** So viele Tage vorher erscheint die Arbeit mit Countdown auf dem Startbildschirm. */
export const COUNTDOWN_TAGE = 14;
export const TAGES_LAENGE = 10;
/** Davon aus den Schwerpunkt-Themen des Tages, der Rest wiederholt die anderen. */
const FOKUS_ANTEIL = 6;
const TAG = 86_400_000;

export type PlanKarte = KartenZustand & { zuletzt: number };
/** Lernkartei-Karten aller Module, Schlüssel "modulId/aufgabeId". */
export type KartenAlle = Map<string, PlanKarte>;
export type PlanAufgabe = { modul: Modul; aufgabe: Aufgabe };

export const kartenSchluessel = (modulId: string, aufgabeId: string) => `${modulId}/${aufgabeId}`;

export function countdownSichtbar(arbeit: Klassenarbeit, jetzt: number): boolean {
  const t = tageBis(arbeit.datum, jetzt);
  return t >= 0 && t <= COUNTDOWN_TAGE && !istVorbei(arbeit, jetzt);
}

export function countdownText(tage: number): string {
  if (tage === 0) return 'heute';
  if (tage === 1) return 'morgen';
  return `in ${tage} Tagen`;
}

function themaAufgaben(thema: SpickThema, arbeit: Klassenarbeit, module: Modul[]): PlanAufgabe[] {
  return module
    .filter((m) => arbeit.module.includes(m.id))
    .flatMap((modul) => sichtbar(modul).filter((a) => thema.regeln.includes(a.regel)).map((aufgabe) => ({ modul, aufgabe })));
}

export type ThemaStand = {
  thema: SpickThema;
  /** 0 = noch nichts gekonnt, 1 = alles in Fach 5 */
  sicherheit: number;
  /** Anteil der schon geübten Aufgaben, die gerade im Fehlerheft stehen */
  fehlerAnteil: number;
  /** Tage seit dem letzten Üben; Infinity = noch nie */
  tageHer: number;
  /** Je höher, desto eher ist das Thema heute dran */
  dringlichkeit: number;
};

/**
 * Wie sicher sitzt jedes Thema? Schwache Themen und solche, die lange nicht dran waren,
 * werden dringender – so kommen über die Tage alle Themen vor, die schwachen öfter.
 */
export function themenStand(arbeit: Klassenarbeit, module: Modul[], karten: KartenAlle, jetzt: number): ThemaStand[] {
  return arbeit.themen.map((thema) => {
    const liste = themaAufgaben(thema, arbeit, module);
    let summe = 0;
    let zuletzt = 0;
    let geuebt = 0;
    let fehler = 0;
    for (const { modul, aufgabe } of liste) {
      const k = karten.get(kartenSchluessel(modul.id, aufgabe.id));
      summe += k ? Math.max(0, k.fach - 1) / 4 : 0;
      if (k) {
        geuebt++;
        fehler += k.imFehlerheft;
        if (k.zuletzt > zuletzt) zuletzt = k.zuletzt;
      }
    }
    const sicherheit = liste.length ? summe / liste.length : 1;
    const fehlerAnteil = geuebt ? fehler / geuebt : 0;
    const tageHer = zuletzt ? Math.floor((jetzt - zuletzt) / TAG) : Infinity;
    // Echte Fehler wiegen am meisten, dann wenig Geübtes, dann lange nicht mehr dran gewesen
    const dringlichkeit = liste.length === 0 ? -1 : fehlerAnteil + (1 - sicherheit) / 2 + Math.min(tageHer, 4) / 8;
    return { thema, sicherheit, fehlerAnteil, tageHer, dringlichkeit };
  });
}

/** Die 2 Themen, um die es heute vor allem geht (bei Gleichstand in der Reihenfolge der Arbeit). */
export function heutigerFokus(arbeit: Klassenarbeit, module: Modul[], karten: KartenAlle, jetzt: number, anzahl = 2): SpickThema[] {
  return themenStand(arbeit, module, karten, jetzt)
    .filter((t) => t.dringlichkeit >= 0)
    .map((t, i) => ({ ...t, i }))
    .sort((a, b) => b.dringlichkeit - a.dringlichkeit || a.i - b.i)
    .slice(0, anzahl)
    .map((t) => t.thema);
}

/**
 * Die Runde für heute: 6 Aufgaben aus den Schwerpunkt-Themen, 4 aus den übrigen Themen der Arbeit.
 * Innerhalb gilt die Lernkartei: fällige zuerst, dann neue. Rechenaufgaben füllen auf.
 */
export function planeTagesrunde(
  arbeit: Klassenarbeit,
  module: Modul[],
  karten: KartenAlle,
  jetzt: number,
  zufall: () => number = Math.random,
): PlanAufgabe[] {
  const fokus = heutigerFokus(arbeit, module, karten, jetzt);
  const alle = new Map<string, PlanAufgabe & { id: string; themen: SpickThema[] }>();
  for (const thema of arbeit.themen) {
    for (const p of themaAufgaben(thema, arbeit, module)) {
      const id = kartenSchluessel(p.modul.id, p.aufgabe.id);
      const da = alle.get(id);
      if (da) da.themen.push(thema);
      else alle.set(id, { ...p, id, themen: [thema] });
    }
  }
  const liste = [...alle.values()];
  const genommen = new Set<string>();
  const wahl = (aus: typeof liste, n: number) => {
    const w = waehleAufgaben(aus.filter((p) => !genommen.has(p.id)), karten, n, jetzt, zufall);
    w.forEach((p) => genommen.add(p.id));
    return w;
  };
  // Jedes Schwerpunkt-Thema bekommt seinen Anteil – sonst schluckt ein großes Thema alle Plätze
  const runde: PlanAufgabe[] = [];
  fokus.forEach((thema, i) => {
    const anteil = Math.ceil((FOKUS_ANTEIL - runde.length) / (fokus.length - i));
    runde.push(...wahl(liste.filter((p) => p.themen.includes(thema)), anteil));
  });
  runde.push(...wahl(liste.filter((p) => !p.themen.some((t) => fokus.includes(t))), TAGES_LAENGE - runde.length));
  // Zu wenig? Mit weiteren Aufgaben der Arbeit auffüllen, zuletzt mit Rechenaufgaben (neue Zahlen).
  if (runde.length < TAGES_LAENGE) runde.push(...wahl(liste, TAGES_LAENGE - runde.length));
  const generatoren = liste.filter((p) => p.aufgabe.typ === 'generator');
  while (runde.length < TAGES_LAENGE && generatoren.length > 0) runde.push(generatoren[Math.floor(zufall() * generatoren.length)]);
  return mischen(
    runde.map(({ modul, aufgabe }) => ({ modul, aufgabe })),
    zufall,
  );
}

// „Heute geschafft“ merkt sich das Gerät pro Profil und Arbeit (nur das Datum der letzten Tagesrunde).
const erledigtKey = (profilId: number, arbeitId: string) => `lernapp.tagesplan.${profilId}.${arbeitId}`;

export function tagesKennung(jetzt: number): string {
  const d = new Date(jetzt);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function heuteErledigt(profilId: number, arbeitId: string, jetzt: number): boolean {
  return localStorage.getItem(erledigtKey(profilId, arbeitId)) === tagesKennung(jetzt);
}

export function markiereErledigt(profilId: number, arbeitId: string, jetzt: number) {
  localStorage.setItem(erledigtKey(profilId, arbeitId), tagesKennung(jetzt));
}

/** Eine Runde nur zu einem Thema der Arbeit (z. B. „das sitzt noch nicht“). Fällige zuerst, dann neue. */
export function planeThemenrunde(
  arbeit: Klassenarbeit,
  thema: SpickThema,
  module: Modul[],
  karten: KartenAlle,
  jetzt: number,
  laenge = TAGES_LAENGE,
  zufall: () => number = Math.random,
): PlanAufgabe[] {
  const liste = themaAufgaben(thema, arbeit, module).map((p) => ({ ...p, id: kartenSchluessel(p.modul.id, p.aufgabe.id) }));
  const runde: PlanAufgabe[] = waehleAufgaben(liste, karten, laenge, jetzt, zufall);
  const generatoren = liste.filter((p) => p.aufgabe.typ === 'generator');
  while (runde.length < laenge && generatoren.length > 0) runde.push(generatoren[Math.floor(zufall() * generatoren.length)]);
  return mischen(
    runde.map(({ modul, aufgabe }) => ({ modul, aufgabe })),
    zufall,
  );
}
