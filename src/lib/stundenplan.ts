// Stundenplan pro Profil: welche Fächer an welchem Wochentag (Mo–Fr). Keine Uhrzeiten, Räume oder Lehrkräfte.
// Daraus: der nächste Schultag und pro Fach ein Übungsvorschlag.
import { fachSchluessel } from './faecher.ts';

/** 5 Listen (Montag bis Freitag) mit Fachnamen. */
export type Stundenplan = string[][];

export const SCHULTAGE = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag'];
export const SCHULTAGE_KURZ = ['Mo', 'Di', 'Mi', 'Do', 'Fr'];

/** Fächer zum Ankreuzen (weitere kann man selbst hinzufügen). */
export const STANDARD_FAECHER = [
  'Deutsch',
  'Mathe',
  'Englisch',
  'Französisch',
  'Spanisch',
  'Latein',
  'Biologie',
  'Physik',
  'Chemie',
  'Sachunterricht',
  'Geschichte',
  'Erdkunde',
  'PoWi',
  'Arbeitslehre',
  'Religion',
  'Ethik',
  'Kunst',
  'Musik',
  'Sport',
  'Informatik',
];

export function leererPlan(): Stundenplan {
  return [[], [], [], [], []];
}

export function hatFach(tag: string[], fach: string): boolean {
  const k = fachSchluessel(fach);
  return tag.some((f) => fachSchluessel(f) === k);
}

/** Fach an einem Tag an- oder abhaken (Tag 0 = Montag). */
export function fachUmschalten(plan: Stundenplan | undefined, tag: number, fach: string): Stundenplan {
  const neu = (plan ?? leererPlan()).map((t) => [...t]);
  const k = fachSchluessel(fach);
  neu[tag] = hatFach(neu[tag], fach) ? neu[tag].filter((f) => fachSchluessel(f) !== k) : [...neu[tag], fach];
  return neu;
}

/** Alle Fächer im Plan, ohne doppelte (Reihenfolge wie zuerst eingetragen). */
export function faecherImPlan(plan: Stundenplan | undefined): string[] {
  const gesehen = new Set<string>();
  const liste: string[] = [];
  for (const tag of plan ?? []) {
    for (const f of tag) {
      const k = fachSchluessel(f);
      if (!gesehen.has(k)) {
        gesehen.add(k);
        liste.push(f);
      }
    }
  }
  return liste;
}

export type Schultag = { tag: number; datum: string; wann: string; faecher: string[] };

function iso(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** Der nächste Tag ab morgen, an dem laut Plan Schule ist ("Morgen", "Am Montag" …). */
export function naechsterSchultag(plan: Stundenplan | undefined, jetzt: number): Schultag | null {
  if (!plan || plan.every((t) => t.length === 0)) return null;
  const heute = new Date(jetzt);
  for (let i = 1; i <= 7; i++) {
    const d = new Date(heute.getFullYear(), heute.getMonth(), heute.getDate() + i);
    const tag = (d.getDay() + 6) % 7; // 0 = Montag
    if (tag > 4 || plan[tag].length === 0) continue;
    return { tag, datum: iso(d), wann: i === 1 ? 'Morgen' : `Am ${SCHULTAGE[tag]}`, faecher: plan[tag].filter((f, j, a) => a.findIndex((x) => fachSchluessel(x) === fachSchluessel(f)) === j) };
  }
  return null;
}

type ModulKurz = { id: string; fach: string };
type StandKurz = { lernstand: number | null; faellig: number };

/** Übungsvorschlag für ein Fach: erst fällige Wiederholungen, dann das schwächste angefangene Thema, sonst ein neues. */
export function vorschlagFuerFach<M extends ModulKurz>(fach: string, module: M[], status: Record<string, StandKurz | undefined>): M | undefined {
  const k = fachSchluessel(fach);
  const liste = module.filter((m) => fachSchluessel(m.fach) === k);
  if (liste.length === 0) return undefined;
  const st = (m: M) => status[m.id] ?? { lernstand: null, faellig: 0 };
  const faellig = liste.filter((m) => st(m).faellig > 0).sort((a, b) => st(b).faellig - st(a).faellig);
  if (faellig.length) return faellig[0];
  const angefangen = liste.filter((m) => st(m).lernstand !== null && st(m).lernstand! < 0.9).sort((a, b) => st(a).lernstand! - st(b).lernstand!);
  if (angefangen.length) return angefangen[0];
  const neu = liste.find((m) => st(m).lernstand === null);
  if (neu) return neu;
  return [...liste].sort((a, b) => st(a).lernstand! - st(b).lernstand!)[0];
}
