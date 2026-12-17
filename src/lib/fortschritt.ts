// Fortschritt eines Moduls aus den Lernkartei-Karten berechnen.
import { istFaellig, karteiVerteilung, lernstand, standAus, type KartenZustand, type Stand } from './lernkartei';
import { sichtbar } from './ausgeblendet';
import type { Modul } from './types';

export type ModulStatus = {
  /** 0..1 oder null (noch nichts geübt) */
  lernstand: number | null;
  faellig: number;
  neu: number;
  /** Aufgaben im Fehlerheft */
  fehler: number;
  regeln: Record<string, Stand>;
  /** Lernstand 0..1 pro Regel, null = noch nichts geübt */
  regelLernstand: Record<string, number | null>;
  /** Karten in Lernkartei-Fach 1 … 5 */
  kartei: number[];
};

export function modulStatus(modul: Modul, karten: Map<string, KartenZustand>, jetzt: number): ModulStatus {
  const aufgaben = sichtbar(modul);
  const fachVon = (id: string) => karten.get(id)?.fach ?? 0;
  let faellig = 0;
  let neu = 0;
  let fehler = 0;
  for (const a of aufgaben) {
    const k = karten.get(a.id);
    if (k?.imFehlerheft === 1) fehler++;
    if (!k) neu++;
    else if (istFaellig(k, jetzt)) faellig++;
  }
  const regeln: Record<string, Stand> = {};
  const regelLernstand: Record<string, number | null> = {};
  for (const r of modul.regeln) {
    const f = aufgaben.filter((a) => a.regel === r.id).map((a) => fachVon(a.id));
    regeln[r.id] = standAus(f);
    regelLernstand[r.id] = lernstand(f);
  }
  const alle = aufgaben.map((a) => fachVon(a.id));
  return { lernstand: lernstand(alle), faellig, neu, fehler, regeln, regelLernstand, kartei: karteiVerteilung(alle) };
}
