// Fokus-Timer: nach einer Lernzeit gibt es eine kurze Pause.
// Die Zeiten werden später im Eltern-Bereich einstellbar (Phase 5).
export const FOKUS = {
  lernMinuten: 10,
  pauseMinuten: 2,
  /** Wer so lange nichts beantwortet hat, hatte schon eine Pause – die Lernzeit beginnt neu. */
  ruheMinuten: 5,
};

const MIN = 60_000;

export type FokusStand = { start: number; letzte: number };

/** Neuer Stand nach einer Aktivität (Runde gestartet, Aufgabe beantwortet). */
export function naechsterFokus(alt: FokusStand | null, jetzt: number): FokusStand {
  if (!alt || jetzt - alt.letzte > FOKUS.ruheMinuten * MIN) return { start: jetzt, letzte: jetzt };
  return { start: alt.start, letzte: jetzt };
}

/** Gelernte Minuten seit der letzten Pause (0, wenn zu lange nichts passiert ist). */
export function gelernteMinuten(stand: FokusStand | null, jetzt: number): number {
  if (!stand || jetzt - stand.letzte > FOKUS.ruheMinuten * MIN) return 0;
  return (jetzt - stand.start) / MIN;
}

export function istPauseFaellig(stand: FokusStand | null, jetzt: number): boolean {
  return gelernteMinuten(stand, jetzt) >= FOKUS.lernMinuten;
}

// Speicher pro Gerät (localStorage), damit die Zeit über mehrere Runden weiterläuft.
const KEY = 'lernapp.fokus';

export function fokusLesen(): FokusStand | null {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    return v && typeof v.start === 'number' && typeof v.letzte === 'number' ? v : null;
  } catch {
    return null;
  }
}

export function fokusAktivitaet(jetzt = Date.now()): FokusStand {
  const neu = naechsterFokus(fokusLesen(), jetzt);
  localStorage.setItem(KEY, JSON.stringify(neu));
  return neu;
}

export function pauseGemacht() {
  localStorage.removeItem(KEY);
}
