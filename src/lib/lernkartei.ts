// Lernkartei-Logik (ohne Datenbank, damit sie leicht testbar ist).
// 5 Fächer: richtig = ein Fach weiter, falsch = zurück in Fach 1.
// Wiederholung nach 0, 1, 3, 7, 14 Tagen (Fach 1 … 5).

/** Aufgaben pro Übungsrunde */
export const RUNDEN_LAENGE = 10;
/** Grundschule: kürzere Runden */
export const RUNDEN_LAENGE_GRUNDSCHULE = 6;

export const INTERVALL_TAGE = [0, 0, 1, 3, 7, 14]; // Index = Fach

export type KartenZustand = {
  fach: number;
  faellig: number;
  richtigInFolge: number;
  /** 1 = steht im Fehlerheft (nach einem Fehler, bis dreimal hintereinander richtig). */
  imFehlerheft: 0 | 1;
};

export function tagesbeginn(t: number): number {
  const d = new Date(t);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

/** mitTipp: richtig, aber mit Hilfe – die Karte bleibt in ihrem Fach (kein Aufstieg, kein Absturz) und kommt bald wieder. */
export function naechsterZustand(alt: KartenZustand | undefined, richtig: boolean, jetzt: number, mitTipp = false): KartenZustand {
  if (richtig && mitTipp) {
    const fach = Math.max(1, alt?.fach ?? 1);
    const d = new Date(tagesbeginn(jetzt));
    d.setDate(d.getDate() + Math.min(1, INTERVALL_TAGE[fach]));
    return { fach, faellig: d.getTime(), richtigInFolge: alt?.richtigInFolge ?? 0, imFehlerheft: alt?.imFehlerheft ?? 0 };
  }
  const fach = richtig ? Math.min(5, (alt?.fach ?? 1) + 1) : 1;
  const richtigInFolge = richtig ? (alt?.richtigInFolge ?? 0) + 1 : 0;
  let imFehlerheft: 0 | 1 = alt?.imFehlerheft ?? 0;
  if (!richtig) imFehlerheft = 1;
  else if (richtigInFolge >= 3) imFehlerheft = 0;
  const d = new Date(tagesbeginn(jetzt));
  d.setDate(d.getDate() + INTERVALL_TAGE[fach]);
  return { fach, faellig: d.getTime(), richtigInFolge, imFehlerheft };
}

export function istFaellig(k: { faellig: number }, jetzt: number): boolean {
  return k.faellig <= jetzt;
}

export type Stand = 'neu' | 'ueben' | 'fast' | 'sitzt';

export const STAND_TEXT: Record<Stand, string> = {
  neu: 'neu',
  ueben: 'üben',
  fast: 'fast',
  sitzt: 'sitzt',
};

/** faecher: Fach jeder Aufgabe, 0 = noch nie beantwortet. */
export function standAus(faecher: number[]): Stand {
  if (faecher.length === 0 || faecher.every((f) => f === 0)) return 'neu';
  const schnitt = faecher.reduce((a, b) => a + b, 0) / faecher.length;
  if (schnitt >= 4.5) return 'sitzt';
  if (schnitt >= 2.5) return 'fast';
  return 'ueben';
}

/** Lernstand 0..1 (Fach 1 = 0 %, Fach 5 = 100 %) oder null, wenn noch nichts geübt. */
export function lernstand(faecher: number[]): number | null {
  if (faecher.length === 0 || faecher.every((f) => f === 0)) return null;
  return faecher.reduce((a, f) => a + Math.max(0, f - 1), 0) / (4 * faecher.length);
}

/** Wie viele Karten in Fach 1 … 5 liegen (Index 0 = Fach 1). Noch nie beantwortete (Fach 0) zählen nicht. */
export function karteiVerteilung(faecher: number[]): number[] {
  const n = [0, 0, 0, 0, 0];
  for (const f of faecher) if (f >= 1) n[Math.min(5, f) - 1]++;
  return n;
}

function mischen<T>(liste: T[], zufall: () => number): T[] {
  const a = [...liste];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(zufall() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * Stellt eine Runde zusammen: zuerst fällige Aufgaben (niedrigstes Fach zuerst),
 * dann neue, dann zum Auffüllen die, die am ehesten wieder dran wären.
 */
export function waehleAufgaben<T extends { id: string }>(
  aufgaben: T[],
  karten: Map<string, KartenZustand>,
  anzahl: number,
  jetzt: number,
  zufall: () => number = Math.random,
): T[] {
  const faellig: T[] = [];
  const neu: T[] = [];
  const rest: T[] = [];
  for (const a of aufgaben) {
    const k = karten.get(a.id);
    if (!k) neu.push(a);
    else if (istFaellig(k, jetzt)) faellig.push(a);
    else rest.push(a);
  }
  const kz = (a: T) => karten.get(a.id)!;
  const faelligSortiert = mischen(faellig, zufall).sort((a, b) => kz(a).fach - kz(b).fach);
  const restSortiert = rest.sort((a, b) => kz(a).faellig - kz(b).faellig);
  const auswahl = [...faelligSortiert, ...mischen(neu, zufall), ...restSortiert].slice(0, anzahl);
  return mischen(auswahl, zufall);
}

/** Runde aus dem Fehlerheft: nur Aufgaben mit imFehlerheft, die schwächsten (niedrigstes Fach) zuerst. */
export function waehleFehlerheft<T extends { id: string }>(
  aufgaben: T[],
  karten: Map<string, KartenZustand>,
  anzahl: number,
  zufall: () => number = Math.random,
): T[] {
  const drin = aufgaben.filter((a) => karten.get(a.id)?.imFehlerheft === 1);
  const sortiert = mischen(drin, zufall)
    .sort((a, b) => karten.get(a.id)!.fach - karten.get(b.id)!.fach)
    .slice(0, anzahl);
  return mischen(sortiert, zufall);
}
