// Noten pro Fach und Durchschnitte (Eltern-Bereich „Noten“). Reine Logik, ohne Datenbank.
import type { Klassenarbeit } from './types';

export type FachNoten = { fach: string; arbeiten: Klassenarbeit[]; schnitt?: number };

/** Mittelwert, oder undefined bei leerer Liste. */
export function schnitt(noten: number[]): number | undefined {
  return noten.length ? noten.reduce((s, n) => s + n, 0) / noten.length : undefined;
}

/** Durchschnitt mit Komma und einer Nachkommastelle: 2,3 – ohne Noten „–“. */
export function schnittText(wert: number | undefined): string {
  return wert === undefined ? '–' : wert.toFixed(1).replace('.', ',');
}

/** Geschriebene Arbeiten (Datum vor heute) nach Fach, älteste zuerst; Fächer nach Name. */
export function notenProFach(arbeiten: Klassenarbeit[], heute: string): FachNoten[] {
  const proFach = new Map<string, Klassenarbeit[]>();
  for (const a of arbeiten) {
    if (a.datum >= heute) continue;
    proFach.set(a.fach, [...(proFach.get(a.fach) ?? []), a]);
  }
  return [...proFach.entries()]
    .sort(([a], [b]) => a.localeCompare(b, 'de'))
    .map(([fach, liste]) => {
      const sortiert = [...liste].sort((a, b) => a.datum.localeCompare(b.datum));
      return { fach, arbeiten: sortiert, schnitt: schnitt(sortiert.flatMap((a) => (typeof a.note === 'number' ? [a.note] : []))) };
    });
}

/** Gesamtschnitt über alle Noten (nicht über die Fach-Schnitte) und Anzahl der Noten. */
export function gesamtSchnitt(faecher: FachNoten[]): { schnitt?: number; anzahl: number } {
  const alle = faecher.flatMap((f) => f.arbeiten.flatMap((a) => (typeof a.note === 'number' ? [a.note] : [])));
  return { schnitt: schnitt(alle), anzahl: alle.length };
}
