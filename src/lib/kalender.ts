// Kalender für Klassenarbeiten: Monatsraster und Spickzettel-Themen aus Modul-Regeln.
// Nur `import type`, damit Node die Datei direkt testen kann.
import type { Klassenarbeit, Modul, SpickThema } from './types';

export const MONATE = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
export const WOCHENTAGE = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];

/** JJJJ-MM-TT aus Jahr, Monat (0–11) und Tag */
export function isoDatum(jahr: number, monat: number, tag: number): string {
  return `${jahr}-${String(monat + 1).padStart(2, '0')}-${String(tag).padStart(2, '0')}`;
}

export function heuteIso(jetzt: number): string {
  const d = new Date(jetzt);
  return isoDatum(d.getFullYear(), d.getMonth(), d.getDate());
}

/** Wochen des Monats, Montag zuerst; null = Tag aus dem Nachbarmonat (leer). */
export function monatsRaster(jahr: number, monat: number): (string | null)[][] {
  const erster = new Date(jahr, monat, 1);
  const versatz = (erster.getDay() + 6) % 7; // Montag = 0
  const tage = new Date(jahr, monat + 1, 0).getDate();
  const zellen: (string | null)[] = [...Array(versatz).fill(null)];
  for (let t = 1; t <= tage; t++) zellen.push(isoDatum(jahr, monat, t));
  while (zellen.length % 7 !== 0) zellen.push(null);
  const wochen: (string | null)[][] = [];
  for (let i = 0; i < zellen.length; i += 7) wochen.push(zellen.slice(i, i + 7));
  return wochen;
}

/** „Mittwoch, 16. Dezember“ */
export function datumLang(iso: string): string {
  const [j, m, t] = iso.split('-').map(Number);
  return new Date(j, m - 1, t).toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' });
}

/** Spickzettel-Themen aus den gewählten Regeln: eine Regel = ein Thema. */
export function themenAusRegeln(module: Modul[], regelIds: Set<string>): SpickThema[] {
  const themen: SpickThema[] = [];
  for (const m of module) {
    for (const r of m.regeln) {
      if (!regelIds.has(`${m.id}/${r.id}`)) continue;
      themen.push({ titel: r.titel, regel: r.text, beispiel: r.beispiel, falle: '', regeln: [r.id], merkspruch: r.merkspruch });
    }
  }
  return themen;
}

/** Welche Regeln (Schlüssel "modulId/regelId") eine Kalender-Arbeit enthält – fürs Bearbeiten. */
export function regelnDerArbeit(arbeit: Klassenarbeit, module: Modul[]): Set<string> {
  const titel = new Set(arbeit.themen.flatMap((t) => t.regeln));
  const s = new Set<string>();
  for (const m of module) {
    if (!arbeit.module.includes(m.id)) continue;
    for (const r of m.regeln) if (titel.has(r.id)) s.add(`${m.id}/${r.id}`);
  }
  return s;
}
