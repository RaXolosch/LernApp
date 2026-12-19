// Abend-Check „Was brauchst du morgen?“: ab 16 Uhr vor jedem Schultag eine Liste zum Abhaken,
// gebaut aus Stundenplan, eigener Packliste und den Arbeiten am nächsten Tag. Eigene Serie (ein freier Abend pro Woche).
// Nur reine Logik, damit Node die Datei direkt testen kann.
import { fachSchluessel } from './faecher.ts';
import type { Stundenplan } from './stundenplan.ts';
import { istSchulfrei } from './ferien.ts';

const TAG = 86_400_000;

/** Ab dieser Uhrzeit erscheint der Abend-Check auf der Startseite. */
export const ABEND_AB_STUNDE = 16;

/** Pro Woche (Montag bis Sonntag) darf ein Schulabend fehlen, ohne dass die Serie reißt. */
export const FREIE_ABENDE_PRO_WOCHE = 1;

/** Was pro Fach eingepackt wird (Schlüssel = fachSchluessel). Fehlt ein Fach, gelten die Vorschläge. */
export type Packliste = Record<string, string[]>;

/** Punkte, die jeden Abend dazugehören. */
export const ALLGEMEIN = ['Hausaufgaben für morgen erledigt', 'Federmäppchen vollständig', 'Hausaufgabenheft eingepackt'];

const VORSCHLAEGE: Record<string, string[]> = {
  mathe: ['Buch', 'Heft', 'Geodreieck', 'Taschenrechner'],
  englisch: ['Buch', 'Heft', 'Workbook'],
  sport: ['Sportzeug', 'Turnschuhe'],
  kunst: ['Malkasten', 'Zeichenblock'],
  musik: ['Heft'],
  religion: ['Heft'],
  powi: ['Heft'],
};

/** Vorschlag, was man für ein Fach einpackt. */
export function vorschlagSachen(fach: string): string[] {
  return VORSCHLAEGE[fachSchluessel(fach)] ?? ['Buch', 'Heft'];
}

/** Was das Kind für ein Fach einpackt: eigene Liste, sonst der Vorschlag. */
export function sachenFuer(fach: string, packliste: Packliste | undefined): string[] {
  return packliste?.[fachSchluessel(fach)] ?? vorschlagSachen(fach);
}

/** Neue Packliste mit geänderten Sachen für ein Fach (leere Einträge und doppelte fallen weg). */
export function setzeSachen(packliste: Packliste | undefined, fach: string, sachen: string[]): Packliste {
  const sauber = sachen.map((s) => s.trim()).filter((s, i, a) => s && a.findIndex((x) => x.toLowerCase() === s.toLowerCase()) === i);
  return { ...(packliste ?? {}), [fachSchluessel(fach)]: sauber };
}

export type Punkt = { id: string; text: string; fach?: string };

/** Alle Punkte für einen Abend: allgemeine, dann pro Fach die Sachen, dann je Arbeit „gelernt“. */
export function checkPunkte(faecher: string[], packliste: Packliste | undefined, arbeiten: { id: string; fach: string }[] = []): Punkt[] {
  const punkte: Punkt[] = ALLGEMEIN.map((text, i) => ({ id: `allg:${i}`, text }));
  for (const fach of faecher) {
    for (const sache of sachenFuer(fach, packliste)) punkte.push({ id: `${fachSchluessel(fach)}:${sache.toLowerCase()}`, text: sache, fach });
  }
  for (const a of arbeiten) punkte.push({ id: `arbeit:${a.id}`, text: `Für die ${a.fach}-Arbeit gelernt`, fach: a.fach });
  return punkte;
}

/** Sind alle Punkte abgehakt? */
export function allesAbgehakt(punkte: Punkt[], abgehakt: string[]): boolean {
  const set = new Set(abgehakt);
  return punkte.length > 0 && punkte.every((p) => set.has(p.id));
}

export function iso(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function mittag(tag: string): number {
  const [j, m, t] = tag.split('-').map(Number);
  return new Date(j, m - 1, t, 12).getTime();
}

/** Fächer am Tag nach `abend` (JJJJ-MM-TT) – leer, wenn dann keine Schule ist (auch Feiertage und Ferien im Bundesland). */
export function faecherAmTagNach(plan: Stundenplan | undefined, abend: string, bundesland?: string): string[] {
  if (!plan) return [];
  const morgen = new Date(mittag(abend) + TAG);
  const tag = (morgen.getDay() + 6) % 7; // 0 = Montag
  if (tag > 4 || istSchulfrei(iso(morgen), bundesland)) return [];
  return plan[tag].filter((f, j, a) => a.findIndex((x) => fachSchluessel(x) === fachSchluessel(f)) === j);
}

/** Ist am Tag nach `abend` laut Stundenplan Schule? */
export function istSchulabend(plan: Stundenplan | undefined, abend: string, bundesland?: string): boolean {
  return faecherAmTagNach(plan, abend, bundesland).length > 0;
}

export type Abend = { datum: string; morgen: string; faecher: string[] };

/** Der Abend-Check, der jetzt dran ist: ab 16 Uhr, wenn morgen Schule ist. Sonst null. */
export function abendJetzt(plan: Stundenplan | undefined, jetzt: number, bundesland?: string): Abend | null {
  const d = new Date(jetzt);
  if (d.getHours() < ABEND_AB_STUNDE) return null;
  const datum = iso(d);
  const faecher = faecherAmTagNach(plan, datum, bundesland);
  if (faecher.length === 0) return null;
  return { datum, morgen: iso(new Date(mittag(datum) + TAG)), faecher };
}

function wochenSchluessel(t: number): string {
  const d = new Date(t);
  return iso(new Date(t - ((d.getDay() + 6) % 7) * TAG));
}

export type AbendSerie = { laenge: number; heuteErledigt: boolean };

/**
 * Serie erledigter Abend-Checks bis zum Abend `bis` (einschließlich). Es zählen nur Abende vor einem Schultag.
 * Ein noch offener Abend `bis` reißt die Serie nicht. Ein verpasster Schulabend pro Woche wird verziehen.
 */
export function abendSerie(erledigt: Set<string>, plan: Stundenplan | undefined, bis: string, bundesland?: string): AbendSerie {
  const heuteErledigt = erledigt.has(bis);
  if (erledigt.size === 0) return { laenge: 0, heuteErledigt };
  const fruehestes = Math.min(...[...erledigt].map(mittag));
  const frei = new Map<string, number>();
  let laenge = 0;
  for (let t = mittag(bis) - (heuteErledigt ? 0 : TAG); t >= fruehestes; t -= TAG) {
    const tag = iso(new Date(t));
    if (erledigt.has(tag)) {
      laenge++;
      continue;
    }
    if (!istSchulabend(plan, tag, bundesland)) continue;
    const w = wochenSchluessel(t);
    const n = (frei.get(w) ?? 0) + 1;
    if (n > FREIE_ABENDE_PRO_WOCHE) break;
    frei.set(w, n);
  }
  return { laenge, heuteErledigt };
}

/** Längste Serie, die es je gab (für Abzeichen, die man behält). */
export function besteAbendSerie(erledigt: Set<string>, plan: Stundenplan | undefined, bundesland?: string): number {
  let best = 0;
  for (const tag of erledigt) best = Math.max(best, abendSerie(erledigt, plan, tag, bundesland).laenge);
  return best;
}

/**
 * Für die Eltern: Schulabende der letzten `anzahl` Tage bis `bis` – erledigt oder nicht. Ein offener Abend `bis` fehlt,
 * ebenso alles vor `ab` (dem ersten Abend, an dem der Check überhaupt erschienen ist).
 */
export function letzteSchulabende(erledigt: Set<string>, plan: Stundenplan | undefined, bis: string, anzahl: number, ab = '', bundesland?: string) {
  const liste: { datum: string; erledigt: boolean }[] = [];
  for (let i = anzahl - 1; i >= 0; i--) {
    const tag = iso(new Date(mittag(bis) - i * TAG));
    const ok = erledigt.has(tag);
    if (!ok && !istSchulabend(plan, tag, bundesland)) continue;
    if (!ok && (tag === bis || tag < ab)) continue;
    liste.push({ datum: tag, erledigt: ok });
  }
  return liste;
}
