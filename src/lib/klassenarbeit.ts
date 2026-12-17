// Klassenarbeiten: Termin-Rechnung und „Darauf musst du achten“ aus der Statistik.
// Nur `import type`, damit Node die Datei direkt testen kann.
import type { Klassenarbeit, SpickThema } from './types';

const TAG = 86_400_000;

function tagesbeginn(t: number): number {
  const d = new Date(t);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

/** Ganze Kalendertage von heute bis zur Arbeit (0 = heute, 1 = morgen, negativ = vorbei). */
export function tageBis(datum: string, jetzt: number): number {
  const [j, m, t] = datum.split('-').map(Number);
  return Math.round((new Date(j, m - 1, t).getTime() - tagesbeginn(jetzt)) / TAG);
}

/** Ab dieser Uhrzeit gilt die Arbeit am Arbeitstag als geschrieben. */
export const ARBEIT_VORBEI_STUNDE = 13;

/** Ist die Arbeit schon geschrieben? (Vergangener Tag, oder Arbeitstag ab 13 Uhr) */
export function istVorbei(arbeit: Klassenarbeit, jetzt: number): boolean {
  const t = tageBis(arbeit.datum, jetzt);
  return t < 0 || (t === 0 && new Date(jetzt).getHours() >= ARBEIT_VORBEI_STUNDE);
}

/** Der Spickzettel erscheint ab dem Vortag und bleibt bis die Arbeit geschrieben ist. */
export function spickzettelSichtbar(arbeit: Klassenarbeit, jetzt: number): boolean {
  const t = tageBis(arbeit.datum, jetzt);
  return (t === 0 || t === 1) && !istVorbei(arbeit, jetzt);
}

/** Nach der Arbeit bis zu 7 Tage lang nach der Note fragen, solange keine eingetragen ist. */
export function noteFragen(arbeit: Klassenarbeit, jetzt: number): boolean {
  return istVorbei(arbeit, jetzt) && tageBis(arbeit.datum, jetzt) >= -7 && !arbeit.note;
}

export function wannText(arbeit: Klassenarbeit, jetzt: number): string {
  const t = tageBis(arbeit.datum, jetzt);
  if (t < 0) return t === -1 ? 'gestern gewesen' : `vor ${-t} Tagen gewesen`;
  return t === 0 ? 'heute' : t === 1 ? 'morgen' : `in ${t} Tagen`;
}

export type ThemaFehler = { thema: SpickThema; fehler: number; versuche: number };

/**
 * Die Themen mit den meisten falschen Antworten (nur Themen mit mindestens einem Fehler).
 * Bei Gleichstand zählt die höhere Fehlerquote.
 */
export function schwacheThemen(
  arbeit: Klassenarbeit,
  antworten: { modulId: string; regelId: string; richtig: boolean }[],
  anzahl = 3,
): ThemaFehler[] {
  const module = new Set(arbeit.module);
  return arbeit.themen
    .map((thema) => {
      const regeln = new Set(thema.regeln);
      let fehler = 0;
      let versuche = 0;
      for (const a of antworten) {
        if (!module.has(a.modulId) || !regeln.has(a.regelId)) continue;
        versuche++;
        if (!a.richtig) fehler++;
      }
      return { thema, fehler, versuche };
    })
    .filter((t) => t.fehler > 0)
    .sort((a, b) => b.fehler - a.fehler || b.fehler / b.versuche - a.fehler / a.versuche)
    .slice(0, anzahl);
}
