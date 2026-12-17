// Eigene Module (z. B. aus einem Lernzettel-Foto erstellt): Datei prüfen, bevor sie ins Profil kommt.
// Reine Logik ohne Datenbank, damit sie getestet werden kann. Speichern steht in db.ts.
// Andere Dateien nur mit Endung „.ts“ importieren (Node führt die Tests direkt aus).
import { pruefeModul } from './validate.ts';
import type { Aufgabe, Modul } from './types';

/** Eigene Module tragen diese Vorsilbe in der id, damit sie nie mit Modulen der App zusammenstoßen. */
export const EIGEN_PRAEFIX = 'eigen-';

export type ImportErgebnis =
  | { ok: true; modul: Modul; entfernt: number }
  | { ok: false; fehler: string };

const istObj = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);

/** "Satzglieder & Fälle!" → "satzglieder-faelle" */
export function kurzname(text: string): string {
  const s = text
    .toLowerCase()
    .replace(/ä/g, 'ae')
    .replace(/ö/g, 'oe')
    .replace(/ü/g, 'ue')
    .replace(/ß/g, 'ss')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);
  return s || 'modul';
}

/** Freie id mit Vorsilbe "eigen-"; ist sie schon belegt, kommt -2, -3 … dran. */
export function freieId(wunsch: string, belegt: Set<string>): string {
  const basis = wunsch.startsWith(EIGEN_PRAEFIX) ? wunsch : EIGEN_PRAEFIX + wunsch;
  if (!belegt.has(basis)) return basis;
  for (let i = 2; ; i++) if (!belegt.has(`${basis}-${i}`)) return `${basis}-${i}`;
}

/** Ohne den Dateinamen vorne ("datei: …") – für die Anzeige. */
const ohneDatei = (meldung: string) => meldung.replace(/^[^:]*: /, '');

/**
 * Prüft eine eingelesene Modul-Datei. Anders als bei den Modulen der App wird nicht alles abgelehnt:
 * Fehlerhafte oder doppelte Aufgaben fliegen raus, der Rest bleibt. Die Klasse wird auf die des Profils gesetzt,
 * damit das Kind das Modul auch sieht.
 */
export function pruefeImport(roh: unknown, opt: { klasse: number | null; belegteIds: Set<string> }): ImportErgebnis {
  // Erlaubt auch { "modul": { … } } als Hülle
  if (istObj(roh) && istObj(roh.modul) && roh.aufgaben === undefined) roh = roh.modul;
  if (!istObj(roh)) return { ok: false, fehler: 'Das ist keine Modul-Datei.' };
  if (!Array.isArray(roh.aufgaben) || roh.aufgaben.length === 0) return { ok: false, fehler: 'In der Datei sind keine Aufgaben.' };

  const titel = typeof roh.titel === 'string' ? roh.titel.trim() : '';
  const klasse = opt.klasse ?? (typeof roh.klasse === 'number' ? roh.klasse : 0);
  const id = freieId(kurzname(typeof roh.id === 'string' && roh.id.trim() ? roh.id : titel), opt.belegteIds);
  const basis = { ...roh, id, titel, klasse };

  // Jede Aufgabe einzeln prüfen; nur die brauchbaren behalten (doppelte ids: die erste zählt)
  const gute: Aufgabe[] = [];
  const ids = new Set<string>();
  for (const a of roh.aufgaben) {
    const einzeln = pruefeModul({ ...basis, aufgaben: [a] }, 'import');
    if (!einzeln.modul) continue;
    const aufgabe = einzeln.modul.aufgaben[0];
    if (ids.has(aufgabe.id)) continue;
    ids.add(aufgabe.id);
    gute.push(aufgabe);
  }

  const gesamt = pruefeModul({ ...basis, aufgaben: gute.length ? gute : roh.aufgaben }, 'import');
  if (!gesamt.modul) return { ok: false, fehler: ohneDatei(gesamt.fehler[0] ?? 'Die Datei ist beschädigt.') };
  return { ok: true, modul: gesamt.modul, entfernt: roh.aufgaben.length - gute.length };
}

/** Größe zum Verkleinern: längste Seite höchstens `max` Pixel, Seitenverhältnis bleibt. */
export function zielGroesse(breite: number, hoehe: number, max: number): { breite: number; hoehe: number } {
  const faktor = Math.min(1, max / Math.max(breite, hoehe));
  return { breite: Math.round(breite * faktor), hoehe: Math.round(hoehe * faktor) };
}

/** Längste Seite der verkleinerten Fotos – reicht, um Schrift auf einem Arbeitsblatt zu lesen. */
export const FOTO_MAX_KANTE = 1600;
