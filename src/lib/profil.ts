// Profil-Angaben (Klasse, Schulform, Bundesland) und Schuljahr – reine Logik ohne Datenbank.
import type { Modul } from './types';

export const KLASSEN = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13];

export const SCHULFORMEN = [
  'Grundschule',
  'Hauptschule / Mittelschule',
  'Realschule',
  'Gymnasium',
  'Gesamtschule',
  'Gemeinschafts- / Oberschule',
  'Förderschule',
  'Andere',
];

export const BUNDESLAENDER = [
  'Baden-Württemberg',
  'Bayern',
  'Berlin',
  'Brandenburg',
  'Bremen',
  'Hamburg',
  'Hessen',
  'Mecklenburg-Vorpommern',
  'Niedersachsen',
  'Nordrhein-Westfalen',
  'Rheinland-Pfalz',
  'Saarland',
  'Sachsen',
  'Sachsen-Anhalt',
  'Schleswig-Holstein',
  'Thüringen',
  'Außerhalb Deutschlands',
];

/** Die Angaben, die ein Profil über die Schule hat. */
export type SchulAngaben = { klasse?: number; schulform?: string; bundesland?: string; schuljahr?: number };

/** Sind Klasse, Schulform und Bundesland eingetragen? (Ältere Profile haben sie noch nicht.) */
export function angabenVollstaendig(p: SchulAngaben): boolean {
  return p.klasse !== undefined && !!p.schulform && !!p.bundesland;
}

/** Jahr, in dem das laufende Schuljahr begonnen hat. Neues Schuljahr ab 1. August. */
export function schuljahr(jetzt: number): number {
  const d = new Date(jetzt);
  return d.getMonth() >= 7 ? d.getFullYear() : d.getFullYear() - 1;
}

/** Hat seit dem Eintragen der Klasse ein neues Schuljahr begonnen? Dann fragt die Startseite nach der neuen Klasse. */
export function neuesSchuljahr(p: SchulAngaben, jetzt: number): boolean {
  return p.klasse !== undefined && p.klasse < 13 && p.schuljahr !== undefined && p.schuljahr < schuljahr(jetzt);
}

/** Nur der Stoff der eigenen Klasse. Ohne Klasse (altes Profil) alles. */
export function moduleFuerKlasse(module: Modul[], klasse: number | null | undefined): Modul[] {
  return klasse == null ? module : module.filter((m) => m.klasse === klasse);
}
