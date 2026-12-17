// Fokus-Timer: nach einer Lernzeit gibt es eine kurze Pause.
// Die Lernzeit bis zur Pause ist im Eltern-Bereich einstellbar (0 = keine Pausen).
export const FOKUS = {
  lernMinuten: 15,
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

export function istPauseFaellig(stand: FokusStand | null, jetzt: number, lernMinuten = fokusMinuten()): boolean {
  return lernMinuten > 0 && gelernteMinuten(stand, jetzt) >= lernMinuten;
}

/** Auswahl im Eltern-Bereich; 0 = Fokus-Timer aus. */
export const FOKUS_AUSWAHL = [0, 10, 15, 20, 30];
const MINUTEN_KEY = 'lernapp.fokusMinuten';

/** Eingestellte Lernminuten bis zur Pause (pro Gerät). */
export function fokusMinuten(): number {
  const v = typeof localStorage === 'undefined' ? null : localStorage.getItem(MINUTEN_KEY);
  const n = v === null ? NaN : Number(v);
  return FOKUS_AUSWAHL.includes(n) ? n : FOKUS.lernMinuten;
}

export function setzeFokusMinuten(n: number) {
  localStorage.setItem(MINUTEN_KEY, String(n));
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
