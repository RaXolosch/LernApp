// Kurse (z. B. „USA“): Wissen, das die Kinder nicht aus der Schule kennen. Erst Karten ansehen, dann Fragen dazu.
// Ein Kapitel = ein Modul mit `kapitel`, eine Lektion = eine Regel mit `karten`. Fragen kommen in Runden,
// Checks und Lernkartei erst dran, wenn ihre Lektion geschafft ist. Hier nur Logik und Stand im Speicher; gespeichert wird in db.ts.
import type { KursBildName } from './kursbilder.ts';
import type { Aufgabe, Modul, Regel } from './types.ts';

export type Kurs = { fach: string; titel: string; kapitel: { nr: number; titel: string; text: string; bild: KursBildName; /** nur für diese Klasse (Bonus-Kapitel) */ klasse?: number }[] };

/** Kapitel, die eine Klasse sieht. */
export function kapitelFuer(kurs: Kurs, klasse: number | undefined): Kurs['kapitel'] {
  return kurs.kapitel.filter((k) => k.klasse === undefined || k.klasse === klasse);
}

let gelernt = new Map<string, number>();
const schluessel = (modulId: string, regelId: string) => `${modulId}/${regelId}`;

export function setzeGelernt(liste: { modulId: string; regelId: string; zeit: number }[]) {
  gelernt = new Map(liste.map((x) => [schluessel(x.modulId, x.regelId), x.zeit]));
}

export function merkeGelernt(x: { modulId: string; regelId: string; zeit: number }) {
  gelernt.set(schluessel(x.modulId, x.regelId), x.zeit);
}

export function vergissGelernt(modulId: string) {
  for (const k of [...gelernt.keys()]) if (k.startsWith(modulId + '/')) gelernt.delete(k);
}

/** Wann die Lektion geschafft wurde (undefined = noch nicht). */
export function gelerntAm(modulId: string, regelId: string): number | undefined {
  return gelernt.get(schluessel(modulId, regelId));
}

/** Aufgaben, die schon dran waren. Normale Module: alle. */
export function gelernteAufgaben(modul: Modul): Aufgabe[] {
  if (modul.kapitel === undefined) return modul.aufgaben;
  return modul.aufgaben.filter((a) => gelernt.has(schluessel(modul.id, a.regel)));
}

export function lektionen(modul: Modul): Regel[] {
  return modul.regeln.filter((r) => r.karten);
}

/** So viele Fragen kommen direkt nach den Karten (die ersten der Lektion, sie sind die leichtesten). */
export const LEKTION_FRAGEN = 5;
export function lektionsFragen(modul: Modul, regelId: string): Aufgabe[] {
  return modul.aufgaben.filter((a) => a.regel === regelId).slice(0, LEKTION_FRAGEN);
}

export function kapitelGeschafft(modul: Modul): boolean {
  const l = lektionen(modul);
  return l.length > 0 && l.every((r) => gelernt.has(schluessel(modul.id, r.id)));
}

/** Tag des Stempels: als die letzte Lektion geschafft war. */
export function stempelZeit(modul: Modul): number | undefined {
  if (!kapitelGeschafft(modul)) return undefined;
  return Math.max(...lektionen(modul).map((r) => gelernt.get(schluessel(modul.id, r.id))!));
}

/** Eine Lektion ist offen, wenn alle davor (im selben Kapitel) geschafft sind. */
export function lektionOffen(modul: Modul, regelId: string): boolean {
  const l = lektionen(modul);
  const i = l.findIndex((r) => r.id === regelId);
  return i >= 0 && l.slice(0, i).every((r) => gelernt.has(schluessel(modul.id, r.id)));
}

/** Module eines Kurses in der Reihenfolge der Kapitel. */
export function kapitelModule(kurs: Kurs, module: Modul[]): Modul[] {
  return module.filter((m) => m.fach === kurs.fach && m.kapitel !== undefined && lektionen(m).length > 0).sort((a, b) => a.kapitel! - b.kapitel!);
}

/** Die nächste noch nicht geschaffte Lektion – oder nichts, wenn alles geschafft ist. */
export function naechsteLektion(kurs: Kurs, module: Modul[]): { modul: Modul; regel: Regel } | undefined {
  for (const modul of kapitelModule(kurs, module)) {
    const regel = lektionen(modul).find((r) => !gelernt.has(schluessel(modul.id, r.id)));
    if (regel) return { modul, regel };
  }
  return undefined;
}
