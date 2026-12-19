// Schlanke Belohnung: Tagesziel (aktive Lernzeit), Serie mit einem freien Tag pro Woche, Abzeichen für echtes Können.
// Nur reine Logik, damit Node die Datei direkt testen kann.
import { tagIso } from './lernzeit.ts';

const TAG = 86_400_000;

// ---------- Tagesziel ----------

export const TAGESZIEL_STANDARD = 15;
export const TAGESZIEL_AUSWAHL = [10, 15, 20, 30];

/** Ab welchem Tag (JJJJ-MM-TT) welches Ziel gilt – so gilt ein neues Ziel nicht rückwirkend. */
export type ZielAenderung = { ab: string; minuten: number };

/** Minuten aktiver Lernzeit, die am Tag `tag` als Ziel galten. */
export function tagesziel(p: { tageszielVerlauf?: ZielAenderung[] }, tag: string): number {
  let ziel = TAGESZIEL_STANDARD;
  for (const z of p.tageszielVerlauf ?? []) if (z.ab <= tag) ziel = z.minuten;
  return ziel;
}

/** Neues Ziel ab heute eintragen (eine Änderung am selben Tag ersetzt die vorige). */
export function zielAendern(verlauf: ZielAenderung[] | undefined, heute: string, minuten: number): ZielAenderung[] {
  return [...(verlauf ?? []).filter((z) => z.ab < heute), { ab: heute, minuten }];
}

/** Lernzeit pro Tag (JJJJ-MM-TT → ms) aus den Lernzeit-Einträgen. */
export function zeitProTag(eintraege: { datum: string; aktivMs: number }[]): Map<string, number> {
  const m = new Map<string, number>();
  for (const e of eintraege) m.set(e.datum, (m.get(e.datum) ?? 0) + e.aktivMs);
  return m;
}

/** Tage, an denen das Tagesziel (das an dem Tag galt) erreicht wurde. */
export function zielTage(proTag: Map<string, number>, zielAm: (tag: string) => number): Set<string> {
  const s = new Set<string>();
  for (const [tag, ms] of proTag) if (ms >= zielAm(tag) * 60_000) s.add(tag);
  return s;
}

// ---------- Serie ----------

/** Pro Woche (Montag bis Sonntag) darf ein Tag fehlen, ohne dass die Serie reißt. */
export const FREIE_TAGE_PRO_WOCHE = 1;

function mittag(tag: string): number {
  const [j, m, t] = tag.split('-').map(Number);
  return new Date(j, m - 1, t, 12).getTime();
}

/** Montag der Woche als JJJJ-MM-TT – Schlüssel, um freie Tage pro Woche zu zählen. */
function wochenSchluessel(t: number): string {
  const d = new Date(t);
  return tagIso(t - ((d.getDay() + 6) % 7) * TAG);
}

export type Serie = {
  /** Tage mit erreichtem Ziel in der laufenden Serie */
  laenge: number;
  heuteGeschafft: boolean;
  /** Ist der freie Tag dieser Woche schon verbraucht? */
  freierTagVerbraucht: boolean;
};

/**
 * Serie bis zum Tag `bis` (einschließlich). Schulfreie Tage (`frei`) reißen sie nie. Ist das Ziel an `bis` noch nicht erreicht, zählt der Tag nicht,
 * reißt die Serie aber auch nicht (er läuft ja noch). Ein verpasster Tag pro Woche wird verziehen.
 */
export function serieBis(ziel: Set<string>, bis: string, schulfrei?: (tag: string) => boolean): Serie {
  const heuteGeschafft = ziel.has(bis);
  const frei = new Map<string, number>();
  let laenge = 0;
  let t = mittag(bis);
  if (!heuteGeschafft) t -= TAG; // heute ist noch offen
  // Frühestes mögliches Datum: vorher kann es keine Serie geben
  const fruehestes = Math.min(...[...ziel].map(mittag), Infinity);
  while (t >= fruehestes - TAG) {
    const tag = tagIso(t);
    if (ziel.has(tag)) laenge++;
    else if (schulfrei?.(tag)) {
      // Wochenende, Feiertag, Ferien: zählt nur mit, wenn gelernt wurde – reißt die Serie aber nicht
    } else {
      const w = wochenSchluessel(t);
      const n = (frei.get(w) ?? 0) + 1;
      if (n > FREIE_TAGE_PRO_WOCHE) break;
      frei.set(w, n);
    }
    t -= TAG;
  }
  const dieseWoche = wochenSchluessel(mittag(bis));
  return { laenge, heuteGeschafft, freierTagVerbraucht: laenge > 0 && (frei.get(dieseWoche) ?? 0) >= FREIE_TAGE_PRO_WOCHE };
}

/** Längste Serie, die es je gab (für Abzeichen, die man behält). */
export function besteSerie(ziel: Set<string>, frei?: (tag: string) => boolean): number {
  let best = 0;
  for (const tag of ziel) best = Math.max(best, serieBis(ziel, tag, frei).laenge);
  return best;
}

// Abzeichen: siehe abzeichen.ts
