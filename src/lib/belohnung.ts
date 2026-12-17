// Schlanke Belohnung: Tagesziel (aktive Lernzeit), Serie mit einem freien Tag pro Woche, Abzeichen für echtes Können.
// Nur reine Logik, damit Node die Datei direkt testen kann.
import { tagIso } from './lernzeit.ts';
import type { Stand } from './lernkartei.ts';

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
 * Serie bis zum Tag `bis` (einschließlich). Ist das Ziel an `bis` noch nicht erreicht, zählt der Tag nicht,
 * reißt die Serie aber auch nicht (er läuft ja noch). Ein verpasster Tag pro Woche wird verziehen.
 */
export function serieBis(ziel: Set<string>, bis: string): Serie {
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
    else {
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
export function besteSerie(ziel: Set<string>): number {
  let best = 0;
  for (const tag of ziel) best = Math.max(best, serieBis(ziel, tag).laenge);
  return best;
}

// ---------- Abzeichen ----------

export type AbzeichenDaten = {
  /** Stand jeder Regel aus allen Modulen */
  regeln: { fach: string; stand: Stand }[];
  /** Lernstand 0..1 je Modul (null = noch nichts geübt) */
  module: (number | null)[];
  /** Noten aller Probearbeiten */
  probeNoten: number[];
  /** echte Noten aus Klassenarbeiten */
  arbeitsNoten: number[];
  besteSerie: number;
  zielTage: number;
  /** Längste Serie erledigter Abend-Checks */
  besteAbendSerie?: number;
};

export type Abzeichen = {
  id: string;
  icon: string;
  titel: string;
  /** Was man dafür tun muss */
  text: string;
  erreicht: (d: AbzeichenDaten) => boolean;
};

const sitzt = (d: AbzeichenDaten) => d.regeln.filter((r) => r.stand === 'sitzt');

export const ABZEICHEN: Abzeichen[] = [
  { id: 'regel-1', icon: '🌱', titel: 'Erste Regel sitzt', text: 'Übe eine Regel, bis sie sitzt.', erreicht: (d) => sitzt(d).length >= 1 },
  { id: 'regel-5', icon: '🌿', titel: '5 Regeln sitzen', text: 'Bring 5 Regeln auf „sitzt“.', erreicht: (d) => sitzt(d).length >= 5 },
  { id: 'regel-15', icon: '🌳', titel: '15 Regeln sitzen', text: 'Bring 15 Regeln auf „sitzt“.', erreicht: (d) => sitzt(d).length >= 15 },
  { id: 'regel-30', icon: '🏔️', titel: '30 Regeln sitzen', text: 'Bring 30 Regeln auf „sitzt“.', erreicht: (d) => sitzt(d).length >= 30 },
  { id: 'faecher-3', icon: '🎒', titel: 'Allrounder', text: 'In 3 Fächern sitzt mindestens eine Regel.', erreicht: (d) => new Set(sitzt(d).map((r) => r.fach)).size >= 3 },
  { id: 'thema-1', icon: '🏆', titel: 'Thema gemeistert', text: 'Bring ein ganzes Thema auf 90 %.', erreicht: (d) => d.module.some((m) => m !== null && m >= 0.9) },
  { id: 'thema-3', icon: '👑', titel: '3 Themen gemeistert', text: 'Bring 3 Themen auf 90 %.', erreicht: (d) => d.module.filter((m) => m !== null && m >= 0.9).length >= 3 },
  { id: 'probe-2', icon: '📝', titel: 'Gut vorbereitet', text: 'Schreib eine Probearbeit mit Note 2 oder besser.', erreicht: (d) => d.probeNoten.some((n) => n <= 2) },
  { id: 'probe-1', icon: '⭐', titel: 'Glatte Eins', text: 'Schreib eine Probearbeit mit Note 1.', erreicht: (d) => d.probeNoten.some((n) => n <= 1) },
  { id: 'arbeit-2', icon: '🎓', titel: 'Es hat sich gelohnt', text: 'Bekomm in einer echten Klassenarbeit eine 2 oder besser.', erreicht: (d) => d.arbeitsNoten.some((n) => n <= 2) },
  { id: 'serie-3', icon: '🔥', titel: '3 Tage am Stück', text: 'Schaff dein Tagesziel 3 Tage in Folge.', erreicht: (d) => d.besteSerie >= 3 },
  { id: 'serie-7', icon: '🔥', titel: 'Eine Woche dran', text: 'Schaff dein Tagesziel 7 Tage in Folge.', erreicht: (d) => d.besteSerie >= 7 },
  { id: 'serie-14', icon: '🚀', titel: 'Zwei Wochen dran', text: 'Schaff dein Tagesziel 14 Tage in Folge.', erreicht: (d) => d.besteSerie >= 14 },
  { id: 'serie-30', icon: '🌟', titel: 'Ein ganzer Monat', text: 'Schaff dein Tagesziel 30 Tage in Folge.', erreicht: (d) => d.besteSerie >= 30 },
  { id: 'ziel-10', icon: '🎯', titel: '10 Tagesziele', text: 'Schaff dein Tagesziel an 10 Tagen.', erreicht: (d) => d.zielTage >= 10 },
  { id: 'abend-5', icon: '🎒', titel: 'Ranzen-Profi', text: 'Mach den Abend-Check an 5 Schulabenden in Folge.', erreicht: (d) => (d.besteAbendSerie ?? 0) >= 5 },
  { id: 'abend-20', icon: '🧭', titel: 'Immer bereit', text: 'Mach den Abend-Check an 20 Schulabenden in Folge.', erreicht: (d) => (d.besteAbendSerie ?? 0) >= 20 },
  { id: 'ziel-50', icon: '💎', titel: '50 Tagesziele', text: 'Schaff dein Tagesziel an 50 Tagen.', erreicht: (d) => d.zielTage >= 50 },
];

/** Gespeicherte Abzeichen eines Profils: id → wann erreicht, und ob schon gezeigt. */
export type AbzeichenStand = Record<string, { zeit: number; gesehen: boolean }>;

/**
 * Neu erreichte Abzeichen eintragen. Einmal erreicht, bleibt ein Abzeichen – auch wenn eine Regel später
 * wieder rutscht. Gibt den neuen Stand zurück (der alte bleibt unverändert).
 */
export function aktualisiereAbzeichen(alt: AbzeichenStand, d: AbzeichenDaten, jetzt: number): AbzeichenStand {
  const neu: AbzeichenStand = { ...alt };
  for (const a of ABZEICHEN) if (!neu[a.id] && a.erreicht(d)) neu[a.id] = { zeit: jetzt, gesehen: false };
  return neu;
}

export function ungesehen(stand: AbzeichenStand): Abzeichen[] {
  return ABZEICHEN.filter((a) => stand[a.id] && !stand[a.id].gesehen);
}

export function alleGesehen(stand: AbzeichenStand): AbzeichenStand {
  const neu: AbzeichenStand = {};
  for (const [id, s] of Object.entries(stand)) neu[id] = { ...s, gesehen: true };
  return neu;
}
