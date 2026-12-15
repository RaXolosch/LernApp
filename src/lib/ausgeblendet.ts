// Aufgaben, die das Kind mit „Hatten wir noch nicht“ ausgeblendet hat (gilt fürs aktive Profil).
// Hier liegt nur der Stand im Speicher; gespeichert wird er in db.ts (Tabelle "ausgeblendet").
import type { Aufgabe, Modul } from './types.ts';

let versteckt = new Set<string>();

const schluessel = (modulId: string, aufgabeId: string) => `${modulId}/${aufgabeId}`;

export function setzeAusgeblendet(liste: { modulId: string; aufgabeId: string }[]) {
  versteckt = new Set(liste.map((x) => schluessel(x.modulId, x.aufgabeId)));
}

export function merkeAusgeblendet(modulId: string, aufgabeId: string) {
  versteckt.add(schluessel(modulId, aufgabeId));
}

export function vergissAusgeblendet(modulId: string) {
  for (const k of [...versteckt]) if (k.startsWith(modulId + '/')) versteckt.delete(k);
}

export function istAusgeblendet(modulId: string, aufgabeId: string): boolean {
  return versteckt.has(schluessel(modulId, aufgabeId));
}

/** Die Aufgaben eines Moduls ohne die ausgeblendeten. */
export function sichtbar(modul: Modul): Aufgabe[] {
  if (versteckt.size === 0) return modul.aufgaben;
  return modul.aufgaben.filter((a) => !versteckt.has(schluessel(modul.id, a.id)));
}

export function anzahlAusgeblendet(modul: Modul): number {
  return modul.aufgaben.length - sichtbar(modul).length;
}
