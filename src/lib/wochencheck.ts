// Wochen-Check (Grundschule): statt Probearbeit mit Note ein kurzer Test über das, was diese Woche geübt wurde.
import type { Modul } from './types';

/** So viele Aufgaben hat ein Wochen-Check. */
export const WOCHEN_CHECK_LAENGE = 8;
/** Geübt zählt, was in diesen letzten Tagen beantwortet wurde. */
const TAGE = 7;

/** Kalenderwoche als Schlüssel, z. B. "2026-W52" (ISO: Woche mit dem Donnerstag zählt). */
export function wochenSchluessel(jetzt: number): string {
  const d = new Date(jetzt);
  const tag = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const wt = tag.getUTCDay() || 7;
  tag.setUTCDate(tag.getUTCDate() + 4 - wt);
  const jahr = tag.getUTCFullYear();
  const woche = Math.ceil(((tag.getTime() - Date.UTC(jahr, 0, 1)) / 86_400_000 + 1) / 7);
  return `${jahr}-W${String(woche).padStart(2, '0')}`;
}

/**
 * Module für den Wochen-Check: alle, in denen in den letzten 7 Tagen geübt wurde
 * (am meisten geübte zuerst). Wurde noch nichts geübt, alle sichtbaren Module.
 */
export function wochenModule(antworten: { zeit: number; modulId: string }[], module: Modul[], jetzt: number): { module: Modul[]; geuebt: boolean } {
  const ab = jetzt - TAGE * 86_400_000;
  const zahl = new Map<string, number>();
  for (const a of antworten) if (a.zeit >= ab && a.zeit <= jetzt) zahl.set(a.modulId, (zahl.get(a.modulId) ?? 0) + 1);
  const geuebt = module.filter((m) => zahl.has(m.id)).sort((a, b) => (zahl.get(b.id) ?? 0) - (zahl.get(a.id) ?? 0));
  return geuebt.length > 0 ? { module: geuebt, geuebt: true } : { module, geuebt: false };
}

/** 1–3 Sterne statt einer Note. Einen Stern gibt es immer – fürs Mitmachen. */
export function sterneFuer(richtig: number, gesamt: number): 1 | 2 | 3 {
  if (gesamt === 0) return 1;
  const anteil = richtig / gesamt;
  return anteil >= 0.85 ? 3 : anteil >= 0.6 ? 2 : 1;
}

export const STERNE_TEXT: Record<1 | 2 | 3, string> = {
  1: 'Gut, dass du geübt hast! Schau dir die Fehler an – nächste Woche klappt es besser.',
  2: 'Schon richtig gut! Ein paar Sachen üben wir noch.',
  3: 'Super! Das sitzt richtig gut.',
};
